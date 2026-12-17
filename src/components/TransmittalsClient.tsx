"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Plus, CheckCircle2, Printer, X } from "lucide-react";

interface TransmittalDto {
  id: string;
  number: string;
  subject: string;
  fromCompany: string;
  toCompany: string;
  contents: string;
  status: string;
  sentAt: string;
}

export function TransmittalsClient({
  rows,
  canEdit,
}: {
  rows: TransmittalDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    subject: "",
    fromCompany: "شركة الناغي للمقاولات العامة",
    toCompany: "مكتب دار الاستشارات الهندسية",
    contents: "",
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/transmittals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowForm(false);
        setForm({ ...form, subject: "", contents: "" });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function markReceived(id: string) {
    await fetch("/api/transmittals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "RECEIVED" }),
    });
    router.refresh();
  }

  function exportReport() {
    const lines = [
      "تقرير المراسلات والمنقولات — ALNAGHY NICC",
      `التاريخ: ${new Date().toLocaleDateString("ar-EG")}`,
      "--------------------------------------------",
      ...rows.map(
        (r) =>
          `${r.number} | ${r.subject} | من: ${r.fromCompany} -> إلى: ${r.toCompany} | الحالة: ${r.status === "RECEIVED" ? "تم الاستلام" : "مُرسل"} | المحتويات: ${r.contents}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Transmittals_Report_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Send className="h-6 w-6 text-amber-600" />
            المراسلات والمنقولات (Transmittals)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            توثيق إرسال الـ Submittals والمخططات للموقع والاستشاري مع تقرير رسمي جاهز.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-amber-600" />
            تقرير المراسلات
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              إرسال مراسلة / منقول
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">الرقم</th>
                <th className="px-4 py-3">الموضوع</th>
                <th className="px-4 py-3">من</th>
                <th className="px-4 py-3">إلى (الموقع / الجهة)</th>
                <th className="px-4 py-3">المحتويات</th>
                <th className="px-4 py-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    لا توجد مراسلات بعد.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-extrabold text-slate-900">
                      {r.number}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">
                      {r.subject}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.fromCompany}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.toCompany}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.contents}
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "RECEIVED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          تم الاستلام
                        </span>
                      ) : canEdit ? (
                        <button
                          type="button"
                          onClick={() => markReceived(r.id)}
                          className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 border border-sky-200 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          مُرسل (تأكيد الاستلام)
                        </button>
                      ) : (
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 border border-sky-200">
                          مُرسل
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                إرسال مراسلة / منقول رسمي
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                required
                placeholder="الموضوع (مثال: إرسال Submittal SUB-001 لموقع برج النيل)"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="المرسل (من)"
                  value={form.fromCompany}
                  onChange={(e) =>
                    setForm({ ...form, fromCompany: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="المستلم (الموقع / الجهة)"
                  value={form.toCompany}
                  onChange={(e) =>
                    setForm({ ...form, toCompany: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="تفاصيل المحتويات (مخططات / عينات / اعتمادات)..."
                value={form.contents}
                onChange={(e) => setForm({ ...form, contents: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
                إرسال وتوثيق
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
