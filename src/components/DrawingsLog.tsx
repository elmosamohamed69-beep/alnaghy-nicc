"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Upload,
  Search,
  Archive,
  MessageSquare,
  Download,
  CheckCircle2,
  AlertCircle,
  Eye,
  Trash2,
  Sparkles,
  X,
} from "lucide-react";
import {
  DISCIPLINES,
  DrawingDiscipline,
  ExtractedTitleBlock,
  getDisciplineMeta,
  parseTitleBlockFromFilename,
} from "@/lib/drawings";
import { uploadProjectFile } from "@/lib/upload";
import { PermissionLevel } from "@/lib/tools";

interface RevisionSummary {
  id: string;
  revisionNo: string;
  revisionIndex: number;
  isCurrent: boolean;
  status: string;
  fileName: string;
  fileUrl: string | null;
  dwgFileName: string | null;
  dwgFileUrl: string | null;
  fileSize: number;
  notes: string | null;
  issuedDate: string;
  uploadedByName: string;
  markupCount: number;
  downloadCount: number;
}

interface DrawingItem {
  id: string;
  number: string;
  title: string;
  discipline: string;
  revisions: RevisionSummary[];
}

export function DrawingsLog({
  projectName,
  initialDrawings,
  canUpload,
  currentLevel,
}: {
  projectName: string;
  initialDrawings: DrawingItem[];
  canUpload: boolean;
  currentLevel: PermissionLevel;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [disciplineFilter, setDisciplineFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [reviewItems, setReviewItems] = useState<
    (ExtractedTitleBlock & {
      notes: string;
      pdfFile?: File | null;
      dwgFile?: File | null;
    })[]
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const existingNumbers = useMemo(
    () => new Set(initialDrawings.map((d) => d.number.toUpperCase())),
    [initialDrawings]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialDrawings.filter((d) => {
      if (disciplineFilter !== "ALL" && d.discipline !== disciplineFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.number.toLowerCase().includes(q) || d.title.toLowerCase().includes(q)
      );
    });
  }, [initialDrawings, disciplineFilter, search]);

  const totalCurrent = initialDrawings.length;
  const totalArchived = initialDrawings.reduce(
    (sum, d) => sum + d.revisions.filter((r) => !r.isCurrent).length,
    0
  );
  const totalMarkups = initialDrawings.reduce(
    (sum, d) => sum + (d.revisions[0]?.markupCount ?? 0),
    0
  );

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }

  function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    const grouped = new Map<
      string,
      ExtractedTitleBlock & {
        notes: string;
        pdfFile?: File | null;
        dwgFile?: File | null;
      }
    >();

    for (const f of Array.from(files)) {
      const isDwg = f.name.toLowerCase().endsWith(".dwg");
      const parsed = parseTitleBlockFromFilename(
        f.name.replace(/\.dwg$/i, ".pdf"),
        f.size
      );
      const key = parsed.number.toUpperCase();
      const existing = grouped.get(key);
      if (existing) {
        if (isDwg) existing.dwgFile = f;
        else {
          existing.pdfFile = f;
          existing.fileName = f.name;
          existing.fileSize = f.size;
        }
      } else {
        grouped.set(key, {
          ...parsed,
          fileName: f.name,
          notes: "",
          pdfFile: isDwg ? null : f,
          dwgFile: isDwg ? f : null,
        });
      }
    }
    setReviewItems((prev) => [...prev, ...Array.from(grouped.values())]);
  }

  function loadDemoBatch() {
    const demoFiles = [
      { name: "A-101_Ground_Floor_Plan_Rev2.pdf", size: 2_890_000 },
      { name: "A-102_Typical_Floor_Plan_Rev0.pdf", size: 2_310_000 },
      { name: "P-201_Domestic_Water_Supply_Rev0.pdf", size: 1_950_000 },
    ];
    const parsed = demoFiles.map((f) => ({
      ...parseTitleBlockFromFilename(f.name, f.size),
      notes:
        f.name.startsWith("A-101")
          ? "تعديل الاستشاري النهائي للرد على RFI-045"
          : "",
    }));
    setReviewItems(parsed);
  }

  function updateReviewItem(
    idx: number,
    patch: Partial<
      ExtractedTitleBlock & {
        notes: string;
        pdfFile?: File | null;
        dwgFile?: File | null;
      }
    >
  ) {
    setReviewItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  async function confirmBatchUpload() {
    if (reviewItems.length === 0) return;
    setSubmitting(true);
    try {
      const uploadedItems = [];
      for (const item of reviewItems) {
        let fileUrl: string | null = null;
        let fileName = item.fileName;
        let fileSize = item.fileSize;
        let dwgFileUrl: string | null = null;
        let dwgFileName: string | null = item.dwgFile?.name ?? null;

        if (item.pdfFile) {
          const meta = await uploadProjectFile(item.pdfFile);
          fileUrl = meta.url;
          fileName = meta.fileName;
          fileSize = meta.size;
        }
        if (item.dwgFile) {
          const metaDwg = await uploadProjectFile(item.dwgFile);
          dwgFileUrl = metaDwg.url;
          dwgFileName = metaDwg.fileName;
        }

        uploadedItems.push({
          number: item.number,
          title: item.title,
          discipline: item.discipline,
          revisionNo: item.revisionNo,
          fileName,
          fileUrl,
          dwgFileName,
          dwgFileUrl,
          fileSize,
          notes: item.notes,
        });
      }

      const res = await fetch("/api/drawings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: uploadedItems }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "تعذر تأكيد رفع المخططات");
        return;
      }

      setShowUploadModal(false);
      setReviewItems([]);
      showToast(
        "ok",
        `تم تأكيد رفع ${data.results.length} لوحة وتحديث الأرشيف وسجل التدقيق.`
      );
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <FileSpreadsheet className="h-6 w-6 text-amber-600" />
            المخططات (Drawings)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            سجل اللوحات المعتمدة لمشروع <strong>{projectName}</strong> — النسخة الحالية فقط ظاهرة للموقع مع حفظ الأرشيف كاملًا.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canUpload ? (
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <Upload className="h-4 w-4" />
              رفع مخططات (PDF)
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800">
              <Eye className="h-4 w-4" />
              صلاحيتك: <span className="font-mono">{currentLevel}</span>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            اللوحات الحالية (Current)
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {totalCurrent}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            الإصدارات المؤرشفة (Archived)
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Archive className="h-5 w-5 text-slate-400" />
            {totalArchived}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            التعليقات والـ Markups النشطة
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <MessageSquare className="h-5 w-5 text-amber-600" />
            {totalMarkups}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم اللوحة (A-101) أو العنوان..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDisciplineFilter("ALL")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              disciplineFilter === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            الكل ({initialDrawings.length})
          </button>
          {DISCIPLINES.map((d) => {
            const count = initialDrawings.filter(
              (item) => item.discipline === d.value
            ).length;
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => setDisciplineFilter(d.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  disciplineFilter === d.value
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {d.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Drawings Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">رقم اللوحة</th>
                <th className="px-4 py-3">العنوان</th>
                <th className="px-4 py-3">التخصص</th>
                <th className="px-4 py-3">الإصدار الحالي</th>
                <th className="px-4 py-3">الأرشيف</th>
                <th className="px-4 py-3">Markup</th>
                <th className="px-4 py-3">تاريخ الإصدار</th>
                <th className="px-4 py-3 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    لا توجد مخططات مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filtered.map((drawing) => {
                  const current = drawing.revisions[0];
                  const archivedCount = Math.max(drawing.revisions.length - 1, 0);
                  const disc = getDisciplineMeta(drawing.discipline);

                  return (
                    <tr
                      key={drawing.id}
                      className="transition hover:bg-amber-50/30"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <Link
                          href={`/drawings/${drawing.id}`}
                          className="font-mono text-sm font-extrabold text-slate-900 hover:text-amber-700"
                        >
                          {drawing.number}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/drawings/${drawing.id}`}
                          className="font-semibold text-slate-800 hover:text-amber-700"
                        >
                          {drawing.title}
                        </Link>
                        {current && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                            {current.fileUrl ? (
                              <a
                                href={current.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700 border border-rose-200 hover:bg-rose-100"
                              >
                                PDF: {current.fileName}
                              </a>
                            ) : (
                              <span className="text-slate-400">{current.fileName}</span>
                            )}
                            {current.dwgFileUrl && (
                              <a
                                href={`${current.dwgFileUrl}?download=1`}
                                className="rounded bg-sky-50 px-1.5 py-0.5 font-bold text-sky-700 border border-sky-200 hover:bg-sky-100"
                              >
                                DWG: {current.dwgFileName}
                              </a>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${disc.badgeClass}`}
                        >
                          {disc.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {current && (
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-700 border border-emerald-200">
                            {current.revisionNo}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        {archivedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            <Archive className="h-3 w-3" />
                            {archivedCount} سابق
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        {current && current.markupCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {current.markupCount}
                          </span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {current
                          ? new Date(current.issuedDate).toLocaleDateString(
                              "ar-EG"
                            )
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <Link
                          href={`/drawings/${drawing.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          فتح اللوحة
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload + Title Block Review Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  رفع مخططات PDF — شاشة مراجعة الـ Title Block
                </h2>
                <p className="text-xs text-slate-500">
                  النظام يقرأ رقم اللوحة والعنوان والتخصص والـ Revision تلقائيًا — راجع وصحّح أي قراءة قبل التأكيد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Drop Zone */}
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <Upload className="h-8 w-8 text-amber-600" />
                <div className="text-sm font-bold text-slate-800">
                  اختر ملفات PDF أو DWG (يمكن رفع الاثنين تحت نفس رقم اللوحة)
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.dwg,application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    اختيار ملفات PDF / DWG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewItems((prev) => [
                        ...prev,
                        {
                          fileName: "Drawing.pdf",
                          fileSize: 0,
                          number: String(initialDrawings.length + prev.length + 1),
                          title: "لوحة جديدة",
                          discipline: "ARCHITECTURAL",
                          revisionNo: "Rev 0",
                          confidence: "high",
                          notes: "",
                          pdfFile: null,
                          dwgFile: null,
                        },
                      ])
                    }
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    + إضافة لوحة يدويًا (رقم 1، 2...)
                  </button>
                  <button
                    type="button"
                    onClick={loadDemoBatch}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    تجربة حزمة جاهزة
                  </button>
                </div>
              </div>

              {/* Extracted Review Table */}
              {reviewItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      مراجعة القراءات المستخرجة ({reviewItems.length})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      أي لوحة بنفس الرقم الموجود ستُحفظ كإصدار جديد وتؤرشف النسخة السابقة
                    </span>
                  </div>

                  <div className="space-y-3">
                    {reviewItems.map((item, idx) => {
                      const isRevision = existingNumbers.has(
                        item.number.trim().toUpperCase()
                      );

                      return (
                        <div
                          key={`${item.fileName}-${idx}`}
                          className={`rounded-xl border p-4 ${
                            isRevision
                              ? "border-amber-300 bg-amber-50/40"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-600">
                              {item.fileName}
                            </span>
                            <div className="flex items-center gap-2">
                              {isRevision ? (
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 border border-amber-300">
                                  إصدار جديد ← سيتم أرشفة النسخة السابقة
                                </span>
                              ) : (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                                  لوحة جديدة
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewItems((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                رقم اللوحة
                              </label>
                              <input
                                value={item.number}
                                onChange={(e) =>
                                  updateReviewItem(idx, {
                                    number: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono font-bold focus:border-amber-500 focus:outline-none"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                العنوان
                              </label>
                              <input
                                value={item.title}
                                onChange={(e) =>
                                  updateReviewItem(idx, {
                                    title: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                الإصدار (Rev)
                              </label>
                              <input
                                value={item.revisionNo}
                                onChange={(e) =>
                                  updateReviewItem(idx, {
                                    revisionNo: e.target.value,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono focus:border-amber-500 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                التخصص
                              </label>
                              <select
                                value={item.discipline}
                                onChange={(e) =>
                                  updateReviewItem(idx, {
                                    discipline: e.target
                                      .value as DrawingDiscipline,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
                              >
                                {DISCIPLINES.map((d) => (
                                  <option key={d.value} value={d.value}>
                                    {d.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="md:col-span-2">
                              <label className="mb-1 block text-[11px] font-bold text-rose-700">
                                ملف PDF
                              </label>
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] ?? null;
                                  if (f) {
                                    updateReviewItem(idx, {
                                      pdfFile: f,
                                      fileName: f.name,
                                      fileSize: f.size,
                                    });
                                  }
                                }}
                                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="mb-1 block text-[11px] font-bold text-sky-700">
                                ملف DWG (أوتوكاد)
                              </label>
                              <input
                                type="file"
                                accept=".dwg"
                                onChange={(e) => {
                                  const f = e.target.files?.[0] ?? null;
                                  if (f) updateReviewItem(idx, { dwgFile: f });
                                }}
                                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
                              />
                            </div>
                            <div className="md:col-span-4">
                              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                تقرير اللوحة / الملاحظات
                              </label>
                              <textarea
                                rows={2}
                                value={item.notes}
                                onChange={(e) =>
                                  updateReviewItem(idx, {
                                    notes: e.target.value,
                                  })
                                }
                                placeholder="اكتب التقرير الفني الذي تم عمله في هذه اللوحة..."
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Download className="h-3.5 w-3.5" />
                يتم تسجيل العملية في سجل التدقيق تلقائيًا
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={reviewItems.length === 0 || submitting}
                  onClick={confirmBatchUpload}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting
                    ? "جارٍ الحفظ..."
                    : `تأكيد رفع ${reviewItems.length} لوحة`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
