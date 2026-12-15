"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GitBranch, CheckCircle2, ArrowLeft, Plus, X, XCircle } from "lucide-react";
import { formatCurrency } from "@/lib/tools";

interface ChangeEventDto {
  id: string;
  number: string;
  title: string;
  source: string;
  sourceRef: string | null;
  costCode: string;
  estimatedCost: number;
  status: string;
}

export function ChangeEventsClient({
  events,
  canEdit,
}: {
  events: ChangeEventDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    source: "RFI" as "RFI" | "OWNER_REQUEST" | "SITE_CONDITION",
    sourceRef: "",
    costCode: "03-100",
    estimatedCost: 0,
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/change-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm({ title: "", source: "RFI", sourceRef: "", costCode: "03-100", estimatedCost: 0 });
      notify("تم إنشاء حدث تغيير جديد (Change Event).");
      router.refresh();
    }
  }

  async function transition(id: string, status: "COR" | "APPROVED_CO" | "REJECTED") {
    setBusyId(id);
    try {
      const res = await fetch("/api/change-events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        notify(
          status === "APPROVED_CO"
            ? "تم اعتماد أمر التغيير وتحديث الميزانية والعقد الرئيسي تلقائيًا!"
            : status === "COR"
            ? "تم تحويل الحدث إلى Change Order Request (COR)."
            : "تم رفض حدث التغيير."
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <GitBranch className="h-6 w-6 text-amber-600" />
            أحداث وأوامر التغيير (CE → COR → CO)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            عند اعتماد أمر التغيير (Approved CO) تتحدث <strong>الميزانية</strong> و<strong>العقد الرئيسي</strong> تلقائيًا.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            حدث تغيير جديد (CE)
          </button>
        )}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      <div className="space-y-3">
        {events.map((ce) => (
          <div
            key={ce.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-amber-400">
                  {ce.number}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                  Cost Code: {ce.costCode}
                </span>
                {ce.sourceRef && (
                  <span className="rounded bg-purple-50 px-2 py-0.5 font-mono text-[11px] font-bold text-purple-700 border border-purple-200">
                    {ce.source}: {ce.sourceRef}
                  </span>
                )}
              </div>
              <div className="text-base font-bold text-slate-900">
                {ce.title}
              </div>
              <div className="font-mono text-sm font-extrabold text-amber-700">
                التكلفة التقديرية: {formatCurrency(ce.estimatedCost)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ce.status === "EVENT" && (
                <>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                    CE (حدث تغيير)
                  </span>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === ce.id}
                        onClick={() => transition(ce.id, "COR")}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                      >
                        تحويل إلى COR
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ce.id}
                        onClick={() => transition(ce.id, "REJECTED")}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700"
                      >
                        رفض
                      </button>
                    </>
                  )}
                </>
              )}

              {ce.status === "COR" && (
                <>
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
                    COR (طلب أمر تغيير)
                  </span>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === ce.id}
                        onClick={() => transition(ce.id, "APPROVED_CO")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        اعتماد كـ CO
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ce.id}
                        onClick={() => transition(ce.id, "REJECTED")}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700"
                      >
                        رفض
                      </button>
                    </>
                  )}
                </>
              )}

              {ce.status === "APPROVED_CO" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  CO معتمد (تم تحديث الميزانية والعقد)
                </span>
              )}

              {ce.status === "REJECTED" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800 border border-rose-200">
                  <XCircle className="h-3.5 w-3.5" />
                  مرفوض
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                إنشاء حدث تغيير جديد (Change Event)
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
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">عنوان التغيير *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="مثال: إضافة نقطة كهرباء خارجية للواجهة"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">المصدر</label>
                <select
                  value={form.source}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      source: e.target.value as "RFI" | "OWNER_REQUEST" | "SITE_CONDITION",
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="RFI">RFI</option>
                  <option value="OWNER_REQUEST">طلب المالك</option>
                  <option value="SITE_CONDITION">ظروف موقع</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">المرجع (اختياري)</label>
                <input
                  value={form.sourceRef}
                  onChange={(e) => setForm({ ...form, sourceRef: e.target.value })}
                  placeholder="RFI-048"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Cost Code *</label>
                <input
                  required
                  value={form.costCode}
                  onChange={(e) => setForm({ ...form, costCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">التكلفة التقديرية *</label>
                <input
                  type="number"
                  required
                  value={form.estimatedCost}
                  onChange={(e) =>
                    setForm({ ...form, estimatedCost: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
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
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                حفظ الحدث
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
