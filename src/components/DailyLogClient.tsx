"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Plus, Lock, CheckCircle2, CloudSun, Users } from "lucide-react";

interface DailyLogItem {
  id: string;
  logDate: string;
  weather: string;
  temperature: string;
  workSummary: string;
  equipment: string | null;
  visitors: string | null;
  incidents: string | null;
  laborNotes: string;
  totalWorkers: number;
  status: string;
  signedByName: string | null;
}

export function DailyLogClient({
  logs,
  canEdit,
}: {
  logs: DailyLogItem[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    weather: "مشمس وصافي",
    temperature: "28°C",
    workSummary: "",
    equipment: "",
    visitors: "",
    incidents: "لا توجد حوادث",
    laborNotes: "المقاول العام: 40 عامل | التكييف: 10 فنيين",
    totalWorkers: 50,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/daily-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowForm(false);
        setForm({ ...form, workSummary: "" });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function signLog(id: string) {
    setBusy(true);
    try {
      await fetch("/api/daily-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <ClipboardList className="h-6 w-6 text-amber-600" />
            التقرير اليومي (Daily Log)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            الطقس، العمالة لكل مقاول، المعدات، الزيارات، الأعمال المنفذة، الحوادث — ويُغلق بالتوقيع.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            تقرير اليوم
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-amber-200 bg-white p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              required
              placeholder="الطقس"
              value={form.weather}
              onChange={(e) => setForm({ ...form, weather: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="درجة الحرارة"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              required
              placeholder="إجمالي العمالة"
              value={form.totalWorkers}
              onChange={(e) =>
                setForm({ ...form, totalWorkers: parseInt(e.target.value || "0", 10) })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={2}
              placeholder="الأعمال المنفذة اليوم *"
              value={form.workSummary}
              onChange={(e) => setForm({ ...form, workSummary: e.target.value })}
              className="md:col-span-3 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="تفصيل العمالة لكل مقاول"
              value={form.laborNotes}
              onChange={(e) => setForm({ ...form, laborNotes: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="المعدات"
              value={form.equipment}
              onChange={(e) => setForm({ ...form, equipment: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="الزيارات"
              value={form.visitors}
              onChange={(e) => setForm({ ...form, visitors: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="الحوادث"
              value={form.incidents}
              onChange={(e) => setForm({ ...form, incidents: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
            >
              حفظ التقرير
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {logs.map((log) => (
          <div
            key={log.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-base font-extrabold text-slate-900">
                  {new Date(log.logDate).toLocaleDateString("ar-EG", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 border border-sky-200">
                  <CloudSun className="h-3.5 w-3.5" />
                  {log.weather} • {log.temperature}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-amber-600" />
                  {log.totalWorkers} عامل
                </span>
              </div>

              {log.status === "SIGNED_CLOSED" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                  <Lock className="h-3.5 w-3.5" />
                  مغلق وموقّع ({log.signedByName})
                </span>
              ) : canEdit ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => signLog(log.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  إغلاق وتوقيع
                </button>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  مفتوح
                </span>
              )}
            </div>

            <div className="text-sm leading-relaxed text-slate-800">
              {log.workSummary}
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs md:grid-cols-2">
              <div>
                <strong className="text-slate-700">العمالة:</strong>{" "}
                <span className="text-slate-600">{log.laborNotes}</span>
              </div>
              <div>
                <strong className="text-slate-700">المعدات:</strong>{" "}
                <span className="text-slate-600">{log.equipment || "—"}</span>
              </div>
              <div>
                <strong className="text-slate-700">الزيارات:</strong>{" "}
                <span className="text-slate-600">{log.visitors || "—"}</span>
              </div>
              <div>
                <strong className="text-slate-700">السلامة والحوادث:</strong>{" "}
                <span className="text-slate-600">{log.incidents || "—"}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
