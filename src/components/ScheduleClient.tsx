"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  CalendarClock,
  Flame,
  Plus,
  Upload,
  CheckCircle2,
  Trash2,
  X,
  BarChart3,
} from "lucide-react";

interface TaskDto {
  id: string;
  wbs: string;
  name: string;
  phase: string;
  startDate: string;
  endDate: string;
  plannedPct: number;
  actualPct: number;
  isCritical: boolean;
}

export function ScheduleClient({
  tasks,
  canEdit,
  canDelete,
}: {
  tasks: TaskDto[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    wbs: `1.${tasks.length + 1}`,
    name: "",
    phase: "الهيكل الإنشائي",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
    plannedPct: 0,
    actualPct: 0,
    isCritical: false,
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  // Group phases for chart summary
  const phaseStats = useMemo(() => {
    const map = new Map<string, { count: number; planned: number; actual: number }>();
    for (const t of tasks) {
      const prev = map.get(t.phase) ?? { count: 0, planned: 0, actual: 0 };
      prev.count += 1;
      prev.planned += t.plannedPct;
      prev.actual += t.actualPct;
      map.set(t.phase, prev);
    }
    return Array.from(map.entries()).map(([phase, s]) => ({
      phase,
      count: s.count,
      plannedAvg: Math.round(s.planned / s.count),
      actualAvg: Math.round(s.actual / s.count),
    }));
  }, [tasks]);

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const ext = file.name.toLowerCase();
      const parsedTasks: {
        wbs: string;
        name: string;
        phase: string;
        startDate: string;
        endDate: string;
        plannedPct: number;
        actualPct: number;
        isCritical: boolean;
      }[] = [];

      if (ext.endsWith(".xer")) {
        // Parse Primavera P6 XER TASK table
        const text = await file.text();
        const lines = text.split(/\r?\n/);
        let inTaskTable = false;
        let fields: string[] = [];
        for (const line of lines) {
          if (line.startsWith("%T\t")) {
            inTaskTable = line.trim() === "%T\tTASK";
            continue;
          }
          if (inTaskTable && line.startsWith("%F\t")) {
            fields = line.slice(3).split("\t");
            continue;
          }
          if (inTaskTable && line.startsWith("%R\t")) {
            const vals = line.slice(3).split("\t");
            const row: Record<string, string> = {};
            fields.forEach((f, idx) => (row[f] = vals[idx] ?? ""));
            const name = row.task_name || row.task_code;
            if (name) {
              parsedTasks.push({
                wbs: row.task_code || `P6-${parsedTasks.length + 1}`,
                name,
                phase: row.wbs_id ? `WBS-${row.wbs_id}` : "Primavera P6",
                startDate: (row.target_start_date || row.early_start_date || new Date().toISOString()).slice(0, 10),
                endDate: (row.target_end_date || row.early_end_date || new Date().toISOString()).slice(0, 10),
                plannedPct: Math.min(100, Math.round(parseFloat(row.phys_complete_pct || "0") || 0)),
                actualPct: Math.min(100, Math.round(parseFloat(row.phys_complete_pct || "0") || 0)),
                isCritical: parseFloat(row.total_float_hr_cnt || "99") <= 0,
              });
            }
          }
        }
      } else {
        // Parse Excel (.xlsx / .xls / .csv) exported from Primavera or MS Project
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

        rows.forEach((r, idx) => {
          const vals = Object.values(r);
          const wbs = String(r.WBS ?? r.wbs ?? r["Activity ID"] ?? r["كود"] ?? `1.${idx + 1}`);
          const name = String(
            r.Name ?? r.name ?? r["Activity Name"] ?? r["Task Name"] ?? r["النشاط"] ?? vals[1] ?? `نشاط ${idx + 1}`
          );
          const phase = String(r.Phase ?? r.phase ?? r["المرحلة"] ?? "الجدول المستورد");
          const startRaw = r.Start ?? r.start ?? r["Start Date"] ?? r["البداية"];
          const endRaw = r.Finish ?? r.End ?? r.end ?? r["Finish Date"] ?? r["النهاية"];
          const planned = Number(r.Planned ?? r.plannedPct ?? r["المخطط"] ?? 0) || 0;
          const actual = Number(r.Actual ?? r.actualPct ?? r["الفعلي"] ?? 0) || 0;

          parsedTasks.push({
            wbs,
            name,
            phase,
            startDate: startRaw ? new Date(String(startRaw)).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            endDate: endRaw ? new Date(String(endRaw)).toISOString().slice(0, 10) : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            plannedPct: Math.min(100, Math.max(0, Math.round(planned))),
            actualPct: Math.min(100, Math.max(0, Math.round(actual))),
            isCritical: Boolean(r.Critical ?? r.isCritical ?? false),
          });
        });
      }

      if (parsedTasks.length === 0) {
        notify("لم يتم العثور على أنشطة صالحة داخل الملف — تأكد من أنه XER أو Excel/CSV.");
        return;
      }

      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks: parsedTasks.slice(0, 100) }),
      });
      if (res.ok) {
        notify(`تم استيراد وتقسيم ${Math.min(parsedTasks.length, 100)} نشاط إلى مراحل ورسوم بيانية!`);
        router.refresh();
      }
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks: [form] }),
      });
      if (res.ok) {
        setShowCreate(false);
        setForm({ ...form, name: "" });
        notify("تمت إضافة النشاط إلى الجدول الزمني.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function updateActual(id: string, actualPct: number) {
    await fetch("/api/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, actualPct }),
    });
    router.refresh();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/schedule?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <CalendarClock className="h-6 w-6 text-amber-600" />
            الجدول الزمني (Primavera / MS Project)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ارفع ملف Primavera (`XER` / `Excel` / `CSV`) ليقسّم المراحل تلقائيًا إلى Charts، أو أضف الأنشطة يدويًا.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".xer,.xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileImport}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-amber-600" />
              استيراد Primavera / Excel
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              إضافة نشاط للجدول
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Visual Phase Charts */}
      {phaseStats.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <BarChart3 className="h-4 w-4 text-amber-600" />
            ملخص تقدم المراحل (Charts)
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {phaseStats.map((ps) => (
              <div
                key={ps.phase}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-900">{ps.phase}</span>
                  <span className="text-slate-500">{ps.count} نشاط</span>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>المخطط: {ps.plannedAvg}%</span>
                    <span className="font-bold text-emerald-700">
                      الفعلي: {ps.actualAvg}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      style={{ width: `${ps.actualAvg}%` }}
                      className="h-full rounded-full bg-[#F39200]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">WBS</th>
                <th className="px-4 py-3">النشاط</th>
                <th className="px-4 py-3">المرحلة</th>
                <th className="px-4 py-3">الفترة</th>
                <th className="px-4 py-3 w-64">المخطط vs الفعلي</th>
                {canDelete && <th className="px-4 py-3 text-center">حذف</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    لا توجد أنشطة بعد — استورد ملف Primavera / Excel أو أضف نشاطًا يدويًا.
                  </td>
                </tr>
              ) : (
                tasks.map((t) => {
                  const behind = t.actualPct < t.plannedPct;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-700">
                        {t.wbs}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-bold text-slate-900">
                          {t.name}
                          {t.isCritical && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                              <Flame className="h-3 w-3" />
                              حرج
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {t.phase}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(t.startDate).toLocaleDateString("ar-EG")} —{" "}
                        {new Date(t.endDate).toLocaleDateString("ar-EG")}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-slate-500">
                              مخطط: {t.plannedPct}%
                            </span>
                            <span
                              className={`font-bold ${
                                behind ? "text-rose-600" : "text-emerald-700"
                              }`}
                            >
                              فعلي: {t.actualPct}%
                            </span>
                          </div>
                          {canEdit ? (
                            <input
                              type="range"
                              min={0}
                              max={100}
                              defaultValue={t.actualPct}
                              onMouseUp={(e) =>
                                updateActual(
                                  t.id,
                                  parseInt((e.target as HTMLInputElement).value, 10)
                                )
                              }
                              className="w-full accent-[#F39200]"
                            />
                          ) : (
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                style={{ width: `${t.actualPct}%` }}
                                className={`h-full rounded-full ${
                                  behind ? "bg-amber-500" : "bg-emerald-500"
                                }`}
                              />
                            </div>
                          )}
                        </div>
                      </td>
                      {canDelete && (
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => deleteTask(t.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                إضافة نشاط جديد للجدول الزمني
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="WBS (مثال: 1.1)"
                value={form.wbs}
                onChange={(e) => setForm({ ...form, wbs: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <input
                required
                placeholder="المرحلة (مثال: الهيكل الإنشائي)"
                value={form.phase}
                onChange={(e) => setForm({ ...form, phase: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="اسم النشاط *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div>
                <label className="mb-1 block text-[11px] font-bold">تاريخ البداية</label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold">تاريخ النهاية</label>
                <input
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold">المخطط %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.plannedPct}
                  onChange={(e) =>
                    setForm({ ...form, plannedPct: parseInt(e.target.value || "0", 10) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold">الفعلي %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.actualPct}
                  onChange={(e) =>
                    setForm({ ...form, actualPct: parseInt(e.target.value || "0", 10) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <label className="col-span-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isCritical}
                  onChange={(e) => setForm({ ...form, isCritical: e.target.checked })}
                />
                نشاط على المسار الحرج (Critical Path)
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                حفظ النشاط
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
