"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { FileSignature, Plus, Pencil, Trash2, CheckCircle2, X, Upload, FileText } from "lucide-react";
import { uploadProjectFile } from "@/lib/upload";
import { formatCurrency } from "@/lib/tools";

interface SovLine {
  id: string;
  itemCode: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  approvedCos: number;
  billedPct: number;
}

export function PrimeContractClient({
  lines,
  contractFileName,
  contractFileUrl,
  canEdit,
  canDelete,
}: {
  lines: SovLine[];
  contractFileName: string | null;
  contractFileUrl: string | null;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const contractInputRef = useRef<HTMLInputElement | null>(null);
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SovLine | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    itemCode: "",
    description: "",
    unit: "مقطوعية",
    quantity: 1,
    unitPrice: 0,
    billedPct: 0,
  });

  const totalOriginal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const totalCos = lines.reduce((s, l) => s + l.approvedCos, 0);

  function openCreate() {
    setEditing(null);
    setForm({
      itemCode: `SOV-0${lines.length + 1}`,
      description: "",
      unit: "م3",
      quantity: 100,
      unitPrice: 0,
      billedPct: 0,
    });
    setShowModal(true);
  }

  function openEdit(line: SovLine) {
    setEditing(line);
    setForm({
      itemCode: line.itemCode,
      description: line.description,
      unit: line.unit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      billedPct: line.billedPct,
    });
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/prime-contract", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing.id, ...form } : form),
    });
    if (res.ok) {
      setShowModal(false);
      setToast(editing ? "تم تحديث بند العقد الرئيسي." : "تمت إضافة بند جديد للعقد الرئيسي.");
      setTimeout(() => setToast(null), 3500);
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/prime-contract?id=${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  async function handleContractUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const meta = await uploadProjectFile(file);
    const res = await fetch("/api/prime-contract", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contractFileName: meta.fileName,
        contractFileUrl: meta.url,
      }),
    });
    if (res.ok) {
      setToast(`تم رفع ملف العقد الرئيسي (${meta.fileName}) وحفظه.`);
      setTimeout(() => setToast(null), 3500);
      router.refresh();
    }
  }

  async function handleExcelSovImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    const items = rows.map((r, idx) => {
      const vals = Object.values(r);
      return {
        itemCode: String(r.Code ?? r.itemCode ?? r["كود"] ?? `SOV-${String(idx + 1).padStart(2, "0")}`),
        description: String(r.Description ?? r.description ?? r["البند"] ?? r["الوصف"] ?? vals[1] ?? `بند عقد ${idx + 1}`),
        unit: String(r.Unit ?? r.unit ?? r["الوحدة"] ?? "مقطوعية"),
        quantity: Number(r.Quantity ?? r.quantity ?? r["الكمية"] ?? 1) || 1,
        unitPrice: Number(r.Rate ?? r.unitPrice ?? r["الفئة"] ?? r["السعر"] ?? 0) || 0,
        billedPct: Number(r.Billed ?? r.billedPct ?? r["النسبة"] ?? 0) || 0,
      };
    });
    if (items.length === 0) return;
    const res = await fetch("/api/prime-contract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    if (res.ok) {
      setToast(`تم استيراد ${items.length} بند من Excel إلى العقد الرئيسي.`);
      setTimeout(() => setToast(null), 3500);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <FileSignature className="h-6 w-6 text-amber-600" />
            العقد الرئيسي وجدول الكميات (Prime Contract / SOV)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            إضافة وتعديل بنود عقد المالك وجدول الكميات ومتابعة نسب الصرف والتعديلات المعتمدة.
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <input
              ref={contractInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={handleContractUpload}
            />
            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleExcelSovImport}
            />
            {contractFileUrl && (
              <a
                href={contractFileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <FileText className="h-4 w-4" />
                فتح العقد ({contractFileName})
              </a>
            )}
            <button
              type="button"
              onClick={() => contractInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-amber-600" />
              رفع ملف العقد (PDF/Word)
            </button>
            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <Upload className="h-4 w-4" />
              استيراد بنود (Excel)
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              إضافة بند عقد / SOV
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">قيمة العقد الأصلية</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {formatCurrency(totalOriginal)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="text-xs text-amber-800">أوامر التغيير المعتمدة</div>
          <div className="mt-1 text-xl font-extrabold text-amber-900">
            {formatCurrency(totalCos)}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="text-xs text-emerald-800">قيمة العقد الحالية</div>
          <div className="mt-1 text-xl font-extrabold text-emerald-900">
            {formatCurrency(totalOriginal + totalCos)}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">البند</th>
                <th className="px-4 py-3">الوصف</th>
                <th className="px-4 py-3">الكمية</th>
                <th className="px-4 py-3">الفئة</th>
                <th className="px-4 py-3">الإجمالي</th>
                <th className="px-4 py-3">COs معتمدة</th>
                <th className="px-4 py-3">نسبة الصرف</th>
                {canEdit && <th className="px-4 py-3 text-center">إجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {l.itemCode}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {l.description}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {l.quantity.toLocaleString()} {l.unit}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono">
                    {formatCurrency(l.unitPrice)}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono font-bold">
                    {formatCurrency(l.quantity * l.unitPrice)}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono font-bold text-amber-700">
                    {formatCurrency(l.approvedCos)}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-emerald-700">
                    {l.billedPct}%
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(l)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-amber-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(l.id)}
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
                {editing ? `تعديل ${editing.itemCode}` : "إضافة بند عقد رئيسي (SOV)"}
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
                <label className="mb-1 block text-xs font-bold">كود البند *</label>
                <input
                  required
                  disabled={Boolean(editing)}
                  value={form.itemCode}
                  onChange={(e) => setForm({ ...form, itemCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">الوحدة *</label>
                <input
                  required
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">الوصف *</label>
                <input
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">الكمية</label>
                <input
                  type="number"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: parseFloat(e.target.value || "0") })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">الفئة (سعر الوحدة)</label>
                <input
                  type="number"
                  required
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: parseFloat(e.target.value || "0") })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">نسبة الصرف %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.billedPct}
                  onChange={(e) => setForm({ ...form, billedPct: parseFloat(e.target.value || "0") })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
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
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                حفظ البند
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
