"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckSquare, Check, X, Clock } from "lucide-react";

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <CheckSquare className="h-6 w-6 text-amber-600" />
          الفحوصات (Inspections)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          قوائم فحص جاهزة (Checklists) قبل صب الخرسانة واستلام البنود: كل بند ✓ أو ✗ مع الملاحظات.
        </p>
      </div>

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
    </div>
  );
}
