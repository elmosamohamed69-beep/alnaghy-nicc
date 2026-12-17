"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckSquare, Check, X, Clock, Plus } from "lucide-react";

interface InspectionItemDto {
  id: string;
  label: string;
  result: string;
  note: string | null;
}

interface InspectionDto {
  id: string;
  number: string;
  title: string;
  location: string;
  category: string;
  status: string;
  inspectedAt: string;
  inspectorName: string | null;
  items: InspectionItemDto[];
}

export function InspectionsClient({
  inspections,
  canEdit,
}: {
  inspections: InspectionDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newItemFor, setNewItemFor] = useState<string | null>(null);
  const [newItemLabel, setNewItemLabel] = useState("");

  const [form, setForm] = useState({
    title: "",
    location: "",
    category: "خرسانات",
    itemsText: "مطابقة حديد التسليح مع اللوحة\nالتحقق من البسكوت الخرساني والغطاء\nنظافة الشدة قبل الصب",
  });

  async function setResult(itemId: string, result: "PASS" | "FAIL" | "PENDING") {
    setBusyId(itemId);
    try {
      await fetch("/api/inspections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, result }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateInspection(e: React.FormEvent) {
    e.preventDefault();
    const items = form.itemsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;

    const res = await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        location: form.location,
        category: form.category,
        items,
      }),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm({ ...form, title: "", location: "" });
      router.refresh();
    }
  }

  async function handleAddItem(e: React.FormEvent, inspectionId: string) {
    e.preventDefault();
    if (!newItemLabel.trim()) return;
    const res = await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inspectionId, label: newItemLabel }),
    });
    if (res.ok) {
      setNewItemFor(null);
      setNewItemLabel("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <CheckSquare className="h-6 w-6 text-amber-600" />
            الفحوصات (Inspections)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            قوائم فحص جاهزة (Checklists) قبل صب الخرسانة واستلام البنود: كل بند ✓ أو ✗ مع إضافة بنود جديدة.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            إضافة فحص جديد
          </button>
        )}
      </div>

      {inspections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          لا توجد قوائم فحص بعد — اضغط <strong>«إضافة فحص جديد»</strong>.
        </div>
      ) : (
        <div className="space-y-4">
          {inspections.map((ins) => (
            <div
              key={ins.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-amber-400">
                      {ins.number}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {ins.category}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
                    {ins.title}
                  </h2>
                  <div className="text-xs text-slate-500">
                    {ins.location} • المفتش: {ins.inspectorName ?? "—"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setNewItemFor(newItemFor === ins.id ? null : ins.id)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      + إضافة بند فحص
                    </button>
                  )}
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      ins.status === "PASSED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : ins.status === "FAILED"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {ins.status === "PASSED"
                      ? "مقبول (Passed)"
                      : ins.status === "FAILED"
                      ? "يوجد بنود مرفوضة"
                      : "قيد الفحص"}
                  </span>
                </div>
              </div>

              {newItemFor === ins.id && (
                <form
                  onSubmit={(e) => handleAddItem(e, ins.id)}
                  className="flex gap-2 rounded-xl bg-amber-50 p-3 border border-amber-200"
                >
                  <input
                    required
                    value={newItemLabel}
                    onChange={(e) => setNewItemLabel(e.target.value)}
                    placeholder="اكتب بند الفحص الجديد..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    إضافة
                  </button>
                </form>
              )}

              <div className="divide-y divide-slate-100">
                {ins.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-800">
                        {item.label}
                      </div>
                      {item.note && (
                        <div className="mt-0.5 text-xs text-slate-500">
                          {item.note}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canEdit || busyId === item.id}
                        onClick={() => setResult(item.id, "PASS")}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          item.result === "PASS"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-emerald-50"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        مطابق
                      </button>
                      <button
                        type="button"
                        disabled={!canEdit || busyId === item.id}
                        onClick={() => setResult(item.id, "FAIL")}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          item.result === "FAIL"
                            ? "bg-rose-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-rose-50"
                        }`}
                      >
                        <X className="h-3.5 w-3.5" />
                        ملاحظة
                      </button>
                      {item.result === "PENDING" && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800">
                          <Clock className="h-3 w-3" />
                          معلق
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreateInspection}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                إنشاء قائمة فحص جديدة
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                required
                placeholder="عنوان الفحص (مثال: استلام نجارة وحدادة سقف الدور الأول)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="الموقع"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="خرسانات">خرسانات</option>
                  <option value="معماري">معماري وتشطيبات</option>
                  <option value="MEP">كهروميكانيكا MEP</option>
                  <option value="سلامة">سلامة وصحة مهنية</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  بنود الفحص (كل بند في سطر)
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.itemsText}
                  onChange={(e) => setForm({ ...form, itemsText: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
                حفظ قائمة الفحص
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
