"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Plus, Pencil, Trash2, CheckCircle2, X, FileText, FileSpreadsheet } from "lucide-react";
import { uploadProjectFile } from "@/lib/upload";
import { formatCurrency } from "@/lib/tools";

interface CommitmentDto {
  id: string;
  number: string;
  vendorName: string;
  specialty: string;
  costCode: string;
  originalValue: number;
  approvedCos: number;
  retainagePct: number;
  status: string;
  contractFileName: string | null;
  contractFileUrl: string | null;
  boqFileName: string | null;
  boqFileUrl: string | null;
  boqSummary: string | null;
}

export function CommitmentsClient({
  rows,
  canEdit,
  canDelete,
}: {
  rows: CommitmentDto[];
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CommitmentDto | null>(null);
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [boqFile, setBoqFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    number: "",
    vendorName: "",
    specialty: "",
    costCode: "03-100",
    originalValue: 0,
    retainagePct: 10,
    status: "ACTIVE",
    boqSummary: "",
  });

  function openCreate() {
    setEditing(null);
    setContractFile(null);
    setBoqFile(null);
    setForm({
      number: `SC-00${rows.length + 1}`,
      vendorName: "",
      specialty: "",
      costCode: "03-100",
      originalValue: 0,
      retainagePct: 10,
      status: "ACTIVE",
      boqSummary: "",
    });
    setShowModal(true);
  }

  function openEdit(row: CommitmentDto) {
    setEditing(row);
    setContractFile(null);
    setBoqFile(null);
    setForm({
      number: row.number,
      vendorName: row.vendorName,
      specialty: row.specialty,
      costCode: row.costCode,
      originalValue: row.originalValue,
      retainagePct: row.retainagePct,
      status: row.status,
      boqSummary: row.boqSummary ?? "",
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      let contractFileName = editing?.contractFileName ?? null;
      let contractFileUrl = editing?.contractFileUrl ?? null;
      let boqFileName = editing?.boqFileName ?? null;
      let boqFileUrl = editing?.boqFileUrl ?? null;

      if (contractFile) {
        const meta = await uploadProjectFile(contractFile);
        contractFileName = meta.fileName;
        contractFileUrl = meta.url;
      }
      if (boqFile) {
        const meta = await uploadProjectFile(boqFile);
        boqFileName = meta.fileName;
        boqFileUrl = meta.url;
      }

      const payload = {
        ...form,
        contractFileName,
        contractFileUrl,
        boqFileName,
        boqFileUrl,
      };

      const res = await fetch("/api/commitments", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      if (res.ok) {
        setShowModal(false);
        setToast(
          editing ? "تم تحديث عقد مقاول الباطن." : "تمت إضافة عقد مقاول الباطن والمرفقات بنجاح."
        );
        setTimeout(() => setToast(null), 3500);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/commitments?id=${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  const totalCommitted = rows.reduce(
    (sum, r) => sum + r.originalValue + r.approvedCos,
    0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Briefcase className="h-6 w-6 text-amber-600" />
            عقود الباطن وأوامر الشراء (Commitments)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            إضافة وتعديل عقود مقاولي الباطن وأوامر الشراء وربطها بأكواد التكلفة.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            إضافة عقد باطن / PO
          </button>
        )}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="text-xs text-slate-500">إجمالي العقود وأوامر الشراء</div>
        <div className="mt-1 text-2xl font-extrabold text-slate-900">
          {formatCurrency(totalCommitted)}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">رقم العقد</th>
                <th className="px-4 py-3">المقاول / المورد</th>
                <th className="px-4 py-3">التخصص</th>
                <th className="px-4 py-3">Cost Code</th>
                <th className="px-4 py-3">ملفات العقد والمقايسة</th>
                <th className="px-4 py-3">القيمة</th>
                <th className="px-4 py-3">الاستقطاع</th>
                <th className="px-4 py-3">الحالة</th>
                {canEdit && <th className="px-4 py-3 text-center">إجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-extrabold">
                    {r.number}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">
                    {r.vendorName}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.specialty}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {r.costCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {r.contractFileUrl ? (
                        <a
                          href={r.contractFileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 font-bold text-rose-700 border border-rose-200 hover:bg-rose-100"
                        >
                          <FileText className="h-3 w-3" />
                          العقد PDF
                        </a>
                      ) : (
                        <span className="text-slate-400">بدون عقد</span>
                      )}
                      {r.boqFileUrl && (
                        <a
                          href={r.boqFileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        >
                          <FileSpreadsheet className="h-3 w-3" />
                          المقايسة
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {formatCurrency(r.originalValue + r.approvedCos)}
                  </td>
                  <td className="px-4 py-3 text-xs">{r.retainagePct}%</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        r.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {r.status === "ACTIVE" ? "ساري" : "مغلق"}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-amber-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(r.id)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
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
                {editing ? `تعديل ${editing.number}` : "إضافة عقد مقاول باطن / أمر شراء"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold">رقم العقد *</label>
                <input
                  required
                  disabled={Boolean(editing)}
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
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
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">اسم المقاول / المورد *</label>
                <input
                  required
                  value={form.vendorName}
                  onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">التخصص *</label>
                <input
                  required
                  placeholder="مثال: ألوميتال وواجهات، تكييف..."
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">قيمة العقد *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={form.originalValue}
                  onChange={(e) =>
                    setForm({ ...form, originalValue: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">الاستقطاع %</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={form.retainagePct}
                  onChange={(e) =>
                    setForm({ ...form, retainagePct: parseFloat(e.target.value || "0") })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-rose-700">
                  ملف العقد (PDF)
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setContractFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-[11px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-emerald-700">
                  مقايسة البنود (PDF / Excel)
                </label>
                <input
                  type="file"
                  accept=".pdf,.xlsx,.xls,.csv"
                  onChange={(e) => setBoqFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-[11px]"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">
                  ملخص بنود المقايسة / نطاق العقد
                </label>
                <textarea
                  rows={2}
                  placeholder="تفاصيل البنود والكميات المتفق عليها مع مقاول الباطن..."
                  value={form.boqSummary}
                  onChange={(e) => setForm({ ...form, boqSummary: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                {busy ? "جارٍ الحفظ..." : "حفظ العقد"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
