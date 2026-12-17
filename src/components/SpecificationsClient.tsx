"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Stamp, Plus, Sparkles, Trash2, X, CheckCircle2 } from "lucide-react";

interface SpecDto {
  id: string;
  code: string;
  division: string;
  title: string;
  summary: string;
  linkedSubmittals: string[];
}

export function SpecificationsClient({
  specs,
  canEdit,
  canDelete,
}: {
  specs: SpecDto[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: "",
    division: "",
    title: "",
    summary: "",
  });

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function syncFromSubmittals() {
    setBusy(true);
    try {
      const res = await fetch("/api/specifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "SYNC_FROM_SUBMITTALS" }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`تم توليد ${data.createdCount} قسم مواصفات تلقائيًا من الـ Submittals.`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/specifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "MANUAL", ...form }),
      });
      if (res.ok) {
        setShowForm(false);
        setForm({ code: "", division: "", title: "", summary: "" });
        notify("تمت إضافة قسم المواصفات بنجاح.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/specifications?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <BookOpen className="h-6 w-6 text-amber-600" />
            المواصفات الفنية (Specifications)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            أقسام المواصفات مربوطة بالـ Submittals — يمكنك الإضافة يدويًا أو التوليد التلقائي من الاعتمادات.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={syncFromSubmittals}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              <Sparkles className="h-4 w-4 text-amber-600" />
              توليد من الـ Submittals
            </button>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              إضافة قسم مواصفات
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

      {specs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          لا توجد أقسام مواصفات بعد — اضغط <strong>«إضافة قسم مواصفات»</strong> أو <strong>«توليد من الـ Submittals»</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {specs.map((sp) => (
            <div
              key={sp.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-amber-400">
                  {sp.code}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">
                    {sp.division}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(sp.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <h2 className="text-base font-bold text-slate-900">{sp.title}</h2>
              <p className="text-xs leading-relaxed text-slate-600">
                {sp.summary}
              </p>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                  <Stamp className="h-3.5 w-3.5 text-amber-600" />
                  الاعتمادات المرتبطة:
                </span>
                {sp.linkedSubmittals.length === 0 ? (
                  <span className="text-[11px] text-slate-400">لا يوجد</span>
                ) : (
                  sp.linkedSubmittals.map((num) => (
                    <Link
                      key={num}
                      href="/submittals"
                      className="rounded bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 border border-amber-200 hover:bg-amber-100"
                    >
                      {num}
                    </Link>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                إضافة قسم مواصفات جديد
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="الكود (مثال: 03 30 00)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <input
                required
                placeholder="القسم (Division 03 — خرسانات)"
                value={form.division}
                onChange={(e) => setForm({ ...form, division: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="عنوان المواصفة *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder="ملخص المتطلبات الفنية والاختبارات..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                حفظ المواصفة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
