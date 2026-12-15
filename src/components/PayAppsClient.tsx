"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Receipt, Plus, CheckCircle2, ArrowLeft } from "lucide-react";
import { formatCurrency } from "@/lib/tools";

interface PayAppDto {
  id: string;
  number: string;
  vendorName: string;
  periodLabel: string;
  workCompleted: number;
  retainagePct: number;
  previouslyPaid: number;
  status: string;
}

export function PayAppsClient({
  apps,
  canEdit,
}: {
  apps: PayAppDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    vendorName: "الحديثة للتكييف والتبريد",
    periodLabel: "أبريل 2026",
    workCompleted: 6_000_000,
    retainagePct: 10,
    previouslyPaid: 4_320_000,
  });

  const previewRetainage = (form.workCompleted * form.retainagePct) / 100;
  const previewDue =
    form.workCompleted - previewRetainage - form.previouslyPaid;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/pay-applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      router.refresh();
    }
  }

  async function advanceStatus(id: string, status: "APPROVED" | "ACCOUNTING") {
    await fetch("/api/pay-applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Receipt className="h-6 w-6 text-amber-600" />
            المستخلصات (Pay Applications)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            المعادلة التلقائية:{" "}
            <strong>
              قيمة الأعمال المنفذة − الاستقطاع (Retainage) − المدفوع سابقًا = المستحق الحالي
            </strong>
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            مستخلص جديد
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-amber-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <input
              required
              placeholder="المقاول"
              value={form.vendorName}
              onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="الفترة"
              value={form.periodLabel}
              onChange={(e) =>
                setForm({ ...form, periodLabel: e.target.value })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              required
              placeholder="الأعمال المنفذة"
              value={form.workCompleted}
              onChange={(e) =>
                setForm({
                  ...form,
                  workCompleted: parseFloat(e.target.value || "0"),
                })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
            <input
              type="number"
              required
              placeholder="نسبة الاستقطاع %"
              value={form.retainagePct}
              onChange={(e) =>
                setForm({
                  ...form,
                  retainagePct: parseFloat(e.target.value || "0"),
                })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
            <input
              type="number"
              required
              placeholder="المدفوع سابقًا"
              value={form.previouslyPaid}
              onChange={(e) =>
                setForm({
                  ...form,
                  previouslyPaid: parseFloat(e.target.value || "0"),
                })
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs">
            <span>
              الاستقطاع:{" "}
              <strong className="font-mono text-rose-700">
                − {formatCurrency(previewRetainage)}
              </strong>
            </span>
            <span>
              الصافي المستحق للصرف:{" "}
              <strong className="font-mono text-base text-emerald-700">
                {formatCurrency(previewDue)}
              </strong>
            </span>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 font-bold text-white"
            >
              حفظ المستخلص
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">رقم</th>
                <th className="px-4 py-3">المقاول / الفترة</th>
                <th className="px-4 py-3">الأعمال المنفذة</th>
                <th className="px-4 py-3">الاستقطاع (Retainage)</th>
                <th className="px-4 py-3">المدفوع سابقًا</th>
                <th className="px-4 py-3">المستحق الحالي</th>
                <th className="px-4 py-3">الحالة / إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((pa) => {
                const retainage = (pa.workCompleted * pa.retainagePct) / 100;
                const due = pa.workCompleted - retainage - pa.previouslyPaid;

                return (
                  <tr key={pa.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-extrabold">
                      {pa.number}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">
                        {pa.vendorName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {pa.periodLabel}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {formatCurrency(pa.workCompleted)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-rose-700">
                      − {formatCurrency(retainage)} ({pa.retainagePct}%)
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      − {formatCurrency(pa.previouslyPaid)}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-extrabold text-emerald-700">
                      {formatCurrency(due)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {pa.status === "SUBMITTED" && canEdit ? (
                        <button
                          type="button"
                          onClick={() => advanceStatus(pa.id, "APPROVED")}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white"
                        >
                          اعتماد المستخلص
                        </button>
                      ) : pa.status === "APPROVED" && canEdit ? (
                        <button
                          type="button"
                          onClick={() => advanceStatus(pa.id, "ACCOUNTING")}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-bold text-white"
                        >
                          ترحيل للمحاسبة
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          {pa.status === "ACCOUNTING"
                            ? "في المحاسبة"
                            : pa.status}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
