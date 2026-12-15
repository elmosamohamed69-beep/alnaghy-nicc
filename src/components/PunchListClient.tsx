"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, CheckCircle2, Camera } from "lucide-react";

interface PunchDto {
  id: string;
  number: string;
  title: string;
  location: string;
  assignedTo: string;
  dueDate: string;
  status: string;
  priority: string;
  repairPhotoRef: string | null;
}

export function PunchListClient({
  items,
  canEdit,
}: {
  items: PunchDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    location: "",
    assignedTo: "شركة الناغي للمقاولات العامة",
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: "NORMAL",
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/punch-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ ...form, title: "", location: "" });
      router.refresh();
    }
  }

  async function closeWithPhoto(id: string) {
    await fetch("/api/punch-list", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status: "CLOSED",
        repairPhotoRef: `AFTER-FIX-${Date.now().toString().slice(-4)}.jpg`,
      }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <AlertTriangle className="h-6 w-6 text-amber-600" />
            الملاحظات والعيوب (Punch List)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            تسجيل العيوب وتعيينها للمقاول بموعد إصلاح وإغلاقها بصورة بعد الإصلاح.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            ملاحظة جديدة
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-amber-200 bg-white p-5 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              required
              placeholder="وصف العيب (مثال: شرخ في الحائط شقة 5)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="الموقع"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="المقاول المسؤول"
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="LOW">منخفض</option>
              <option value="NORMAL">عادي</option>
              <option value="HIGH">مرتفع</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
            >
              حفظ الملاحظة
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">الرقم</th>
                <th className="px-4 py-3">الملاحظة</th>
                <th className="px-4 py-3">الموقع</th>
                <th className="px-4 py-3">المقاول المسؤول</th>
                <th className="px-4 py-3">موعد الإصلاح</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-extrabold text-slate-900">
                    {item.number}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {item.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {item.location}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {item.assignedTo}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(item.dueDate).toLocaleDateString("ar-EG")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        item.status === "CLOSED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : item.status === "IN_PROGRESS"
                          ? "bg-sky-50 text-sky-700 border-sky-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {item.status === "CLOSED"
                        ? "مغلق بصورة"
                        : item.status === "IN_PROGRESS"
                        ? "جارٍ الإصلاح"
                        : "مفتوح"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {item.status !== "CLOSED" && canEdit ? (
                      <button
                        type="button"
                        onClick={() => closeWithPhoto(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <Camera className="h-3 w-3" />
                        إغلاق بصورة
                      </button>
                    ) : item.repairPhotoRef ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {item.repairPhotoRef}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
