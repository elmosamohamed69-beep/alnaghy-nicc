"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckSquare, Square, Plus, X } from "lucide-react";

interface MeetingDto {
  id: string;
  number: string;
  title: string;
  date: string;
  location: string;
  attendees: string;
  minutes: string;
  items: {
    id: string;
    task: string;
    owner: string;
    dueDate: string;
    done: boolean;
  }[];
}

export function MeetingsClient({
  meetings,
  canEdit,
}: {
  meetings: MeetingDto[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    date: new Date().toISOString().slice(0, 10),
    location: "غرفة اجتماعات الموقع",
    attendees: "",
    minutes: "",
    actionTask: "",
    actionOwner: "",
    actionDue: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  });

  async function toggleDone(itemId: string, done: boolean) {
    await fetch("/api/meetings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, done }),
    });
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        date: form.date,
        location: form.location,
        attendees: form.attendees,
        minutes: form.minutes,
        actionItems: form.actionTask.trim()
          ? [
              {
                task: form.actionTask,
                owner: form.actionOwner || "مهندس الموقع",
                dueDate: form.actionDue,
              },
            ]
          : [],
      }),
    });
    if (res.ok) {
      setShowCreate(false);
      setForm({ ...form, title: "", attendees: "", minutes: "", actionTask: "", actionOwner: "" });
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <CalendarDays className="h-6 w-6 text-amber-600" />
            الاجتماعات (Meetings)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            محاضر الاجتماعات وبنودها (Action Items) بمسؤول وموعد محدد.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            إضافة اجتماع جديد
          </button>
        )}
      </div>

      {meetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          لا توجد اجتماعات مسجلة بعد — اضغط <strong>«إضافة اجتماع جديد»</strong>.
        </div>
      ) : (
        <div className="space-y-4">
          {meetings.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-amber-400">
                    {m.number}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(m.date).toLocaleDateString("ar-EG")} • {m.location}
                  </span>
                </div>
                <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
                  {m.title}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  <strong>الحضور:</strong> {m.attendees}
                </p>
                <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {m.minutes}
                </p>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-extrabold text-slate-700">
                  بنود المتابعة (Action Items)
                </h3>
                <div className="space-y-2">
                  {m.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleDone(item.id, !item.done)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-right text-xs transition hover:border-amber-300"
                    >
                      <div className="flex items-center gap-2.5">
                        {item.done ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                        <span
                          className={`font-semibold ${
                            item.done
                              ? "line-through text-slate-400"
                              : "text-slate-800"
                          }`}
                        >
                          {item.task}
                        </span>
                      </div>
                      <div className="shrink-0 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700">
                          {item.owner}
                        </span>{" "}
                        • {new Date(item.dueDate).toLocaleDateString("ar-EG")}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                تسجيل محضر اجتماع جديد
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
                placeholder="عنوان الاجتماع *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="مكان الاجتماع"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="الحضور (مثال: م. محمود، الاستشاري...)"
                value={form.attendees}
                onChange={(e) => setForm({ ...form, attendees: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={3}
                placeholder="محضر الاجتماع: بتاريخ اليوم تم الاتفاق على ... بناءً على ..."
                value={form.minutes}
                onChange={(e) => setForm({ ...form, minutes: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                placeholder="بند متابعة / Action Item (اختياري)"
                value={form.actionTask}
                onChange={(e) => setForm({ ...form, actionTask: e.target.value })}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                placeholder="المسؤول عن البند"
                value={form.actionOwner}
                onChange={(e) => setForm({ ...form, actionOwner: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={form.actionDue}
                onChange={(e) => setForm({ ...form, actionDue: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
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
                حفظ الاجتماع
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
