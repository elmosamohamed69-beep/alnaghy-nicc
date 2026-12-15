"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet, Plus, Pencil, Trash2, CheckCircle2, AlertCircle, X } from "lucide-react";
import { formatCurrency } from "@/lib/tools";

interface BudgetLineDto {
  id: string;
  costCode: string;
  description: string;
  originalBudget: number;
  approvedCos: number;
  committedCost: number;
  actualCost: number;
}

export function BudgetClient({
  lines,
  canEdit,
  canDelete,
}: {
  lines: BudgetLineDto[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<BudgetLineDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [form, setForm] = useState({
    costCode: "",
    description: "",
    originalBudget: 0,
    committedCost: 0,
    actualCost: 0,
  });

  const totals = lines.reduce(
    (acc, l) => {
      acc.original += l.originalBudget;
      acc.cos += l.approvedCos;
      acc.committed += l.committedCost;
      acc.actual += l.actualCost;
      return acc;
    },
    { original: 0, cos: 0, committed: 0, actual: 0 }
  );

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  function openCreate() {
    setEditing(null);
    setForm({
      costCode: "",
      description: "",
      originalBudget: 0,
      committedCost: 0,
      actualCost: 0,
    });
    setShowModal(true);
  }

  function openEdit(line: BudgetLineDto) {
    setEditing(line);
    setForm({
      costCode: line.costCode,
      description: line.description,
      originalBudget: line.originalBudget,
      committedCost: line.committedCost,
      actualCost: line.actualCost,
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/budget", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "تعذر حفظ البند");
        return;
      }
      setShowModal(false);
      notify(
        "ok",
        editing ? "تم تحديث بند الميزانية والمصروف الفعلي." : "تمت إضافة بند الميزانية بنجاح."
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/budget?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("ok", "تم حذف بند الميزانية.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Wallet className="h-6 w-6 text-amber-600" />
            الميزانية وأكواد التكلفة (Budget)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            أضف بنود التكلفة، حدّث المصروف الفعلي، وتتعدل الميزانية تلقائيًا عند اعتماد أي أمر تغيير.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            إضافة بند ميزانية
          </button>
        )}
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
            toast.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          {toast.text}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">الميزانية الأصلية</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900">
            {formatCurrency(totals.original)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="text-xs text-amber-800">أوامر التغيير المعتمدة</div>
          <div className="mt-1 text-lg font-extrabold text-amber-900">
            {formatCurrency(totals.cos)}
          </div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
          <div className="text-xs text-sky-800">الميزانية المعدّلة</div>
          <div className="mt-1 text-lg font-extrabold text-sky-900">
            {formatCurrency(totals.original + totals.cos)}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="text-xs text-emerald-800">المصروف الفعلي</div>
          <div className="mt-1 text-lg font-extrabold text-emerald-900">
            {formatCurrency(totals.actual)}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">Cost Code</th>
                <th className="px-4 py-3">البند</th>
                <th className="px-4 py-3">الأصلية</th>
                <th className="px-4 py-3">COs معتمدة</th>
                <th className="px-4 py-3">المعدّلة</th>
                <th className="px-4 py-3">المرتبط</th>
                <th className="px-4 py-3">المصروف الفعلي</th>
                <th className="px-4 py-3">المتبقي</th>
                {canEdit && <th className="px-4 py-3 text-center">إجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((l) => {
                const revised = l.originalBudget + l.approvedCos;
                const remaining = revised - l.actualCost;
                return (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-extrabold text-slate-900">
                      {l.costCode}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {l.description}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {formatCurrency(l.originalBudget)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-bold text-amber-700">
                      {formatCurrency(l.approvedCos)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-extrabold text-slate-900">
                      {formatCurrency(revised)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-sky-700">
                      {formatCurrency(l.committedCost)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-bold text-emerald-700">
                      {formatCurrency(l.actualCost)}
                    </td>
                    <td
                      className={`px-4 py-3 text-xs font-mono font-bold ${
                        remaining < 0 ? "text-rose-600" : "text-slate-700"
                      }`}
                    >
                      {formatCurrency(remaining)}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(l)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                            title="تعديل / تسجيل مصروف فعلي"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(l.id)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="حذف"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editing ? `تعديل بند ${editing.costCode}` : "إضافة بند ميزانية جديد"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  كود التكلفة (Cost Code) *
                </label>
                <input
                  required
                  disabled={Boolean(editing)}
                  placeholder="04-200"
                  value={form.costCode}
                  onChange={(e) => setForm({ ...form, costCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الميزانية الأصلية *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={form.originalBudget}
                  onChange={(e) =>
                    setForm({ ...form, originalBudget: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  وصف البند *
                </label>
                <input
                  required
                  placeholder="مثال: أعمال المباني والبلوك"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  التكلفة المرتبطة (Committed)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.committedCost}
                  onChange={(e) =>
                    setForm({ ...form, committedCost: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-emerald-700">
                  المصروف الفعلي (Actual Cost)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.actualCost}
                  onChange={(e) =>
                    setForm({ ...form, actualCost: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-xs font-mono font-bold"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                {busy ? "جارٍ الحفظ..." : "حفظ البند"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
