"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckSquare, Square } from "lucide-react";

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

  async function toggleDone(itemId: string, done: boolean) {
    await fetch("/api/meetings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, done }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <CalendarDays className="h-6 w-6 text-amber-600" />
          الاجتماعات (Meetings)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          محاضر الاجتماعات وبنودها (Action Items) بمسؤول وموعد محدد.
        </p>
      </div>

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
    </div>
  );
}
