"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Stamp,
  Plus,
  CheckCircle2,
  Clock,
  FileUp,
  AlertCircle,
  X,
  RotateCcw,
} from "lucide-react";
import {
  computeRequiredSubmitDate,
  getSubmittalStatusMeta,
  getSubmittalTypeLabel,
} from "@/lib/workflows";
import { uploadProjectFile } from "@/lib/upload";
import { PermissionLevel } from "@/lib/tools";

interface SubmittalItem {
  id: string;
  number: string;
  category: string;
  referenceCode: string | null;
  location: string | null;
  attachmentCount: number;
  currentStageLabel: string;
  specSection: string;
  title: string;
  type: string;
  status: string;
  currentRevisionNo: string;
  subcontractorName: string;
  createdByName: string;
  ballInCourtName: string | null;
  requiredOnSiteDate: string;
  reviewDays: number;
  fabricationDays: number;
  revisions: {
    id: string;
    revisionNo: string;
    revIndex: number;
    fileName: string;
    fileUrl: string | null;
    notes: string | null;
    outcome: string;
    submittedAt: string;
  }[];
  workflowSteps: {
    id: string;
    stepOrder: number;
    roleLabel: string;
    reviewerName: string;
    status: string;
    comment: string | null;
    decidedAt: string | null;
  }[];
}

export function SubmittalsManager({
  initialSubmittals,
  companies,
  users,
  canAct,
  currentLevel,
}: {
  initialSubmittals: SubmittalItem[];
  companies: { id: string; name: string; type: string }[];
  users: { id: string; name: string; roleTitle: string }[];
  canAct: boolean;
  currentLevel: PermissionLevel;
}) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSubmittals[0]?.id ?? null
  );
  const [decisionComment, setDecisionComment] = useState("");
  const [resubmitFile, setResubmitFile] = useState("");
  const [resubmitUpload, setResubmitUpload] = useState<File | null>(null);
  const [resubmitNotes, setResubmitNotes] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [subUploadFile, setSubUploadFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    category: "SUBMITTAL" as "SUBMITTAL" | "IR" | "QUALITY_CONTROL",
    referenceCode: "",
    location: "",
    attachmentCount: 1,
    currentStageLabel: "عند الاستشاري",
    specSection: "23 64 00",
    title: "",
    type: "PRODUCT_DATA",
    fileName: "Submittal_Package_Rev1.pdf",
    notes: "",
    subcontractorId: companies[0]?.id ?? "",
    requiredOnSiteDate: new Date(Date.now() + 75 * 86400000)
      .toISOString()
      .slice(0, 10),
    reviewDays: 14,
    fabricationDays: 30,
    reviewerIds: users.slice(0, 2).map((u) => u.id),
  });

  const filteredSubmittals =
    categoryFilter === "ALL"
      ? initialSubmittals
      : initialSubmittals.filter((s) => s.category === categoryFilter);

  const active =
    filteredSubmittals.find((s) => s.id === selectedId) ??
    filteredSubmittals[0] ??
    null;

  const approvedCount = initialSubmittals.filter(
    (s) => s.status === "CLOSED" || s.status === "APPROVED"
  ).length;
  const reviseCount = initialSubmittals.filter(
    (s) => s.status === "REVISE_AND_RESUBMIT"
  ).length;
  const pendingCount = initialSubmittals.filter(
    (s) => s.status === "SUBMITTED" || s.status === "INTERNAL_REVIEW"
  ).length;

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleDecide(
    subId: string,
    stepId: string,
    decision:
      | "APPROVED"
      | "APPROVED_AS_NOTED"
      | "REVISE_AND_RESUBMIT"
      | "REJECTED"
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/submittals/${subId}/workflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "DECIDE",
          stepId,
          decision,
          comment: decisionComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "تعذر تسجيل القرار");
        return;
      }
      setDecisionComment("");
      notify("تم تسجيل قرار المراجع وتحديث سلسلة الموافقات.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleResubmit(e: React.FormEvent, subId: string) {
    e.preventDefault();
    if (!resubmitFile.trim() && !resubmitUpload) return;
    setBusy(true);
    try {
      let fileName = resubmitFile;
      let fileUrl: string | null = null;
      if (resubmitUpload) {
        const meta = await uploadProjectFile(resubmitUpload);
        fileName = meta.fileName;
        fileUrl = meta.url;
      }

      const res = await fetch(`/api/submittals/${subId}/workflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "RESUBMIT",
          fileName,
          fileUrl,
          notes: resubmitNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "تعذر إعادة التقديم");
        return;
      }
      setResubmitFile("");
      setResubmitUpload(null);
      setResubmitNotes("");
      notify(`تم إنشاء الإصدار الجديد ${data.revisionNo} وإعادة فتح سلسلة الموافقات.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      let fileUrl: string | null = null;
      let fileName = form.fileName;
      if (subUploadFile) {
        const meta = await uploadProjectFile(subUploadFile);
        fileUrl = meta.url;
        fileName = meta.fileName;
      }

      const res = await fetch("/api/submittals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          fileName,
          fileUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "تعذر إنشاء الاعتماد");
        return;
      }
      setShowCreate(false);
      setSubUploadFile(null);
      setForm({ ...form, title: "", notes: "", referenceCode: "", location: "" });
      setSelectedId(data.id);
      notify(`تم إنشاء ${data.number} وإرساله لسلسلة الموافقين.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function updateStage(subId: string, currentStageLabel: string) {
    await fetch(`/api/submittals/${subId}/workflow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "STAGE", currentStageLabel }),
    });
    notify(`تم تحديث المرحلة الحالية إلى "${currentStageLabel}"`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Stamp className="h-6 w-6 text-amber-600" />
            الاعتمادات وسجل المواد (Submittals Register)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            اعتماد الكتالوجات والعينات والـ Shop Drawings مع سلسلة موافقين تسلسلية وحساب Lead Time.
          </p>
        </div>

        {canAct ? (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Submittal جديد
          </button>
        ) : (
          <span className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800">
            قراءة فقط ({currentLevel})
          </span>
        )}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">إجمالي السجل</div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {initialSubmittals.length}
          </div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
          <div className="text-xs font-semibold text-sky-800">قيد المراجعة</div>
          <div className="mt-1.5 text-2xl font-extrabold text-sky-900">
            {pendingCount}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="text-xs font-semibold text-amber-800">
            عدّل وأعد التقديم
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-900">
            {reviseCount}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="text-xs font-semibold text-emerald-800">معتمد / مغلق</div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-900">
            {approvedCount}
          </div>
        </div>
      </div>

      {/* Category Filter Tabs (Submittals / IR / Quality Control) */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: `الكل (${initialSubmittals.length})` },
          { key: "SUBMITTAL", label: "Submittals (اعتمادات)" },
          { key: "IR", label: "IR (طلبات فحص)" },
          { key: "QUALITY_CONTROL", label: "Quality Control (ضبط الجودة)" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCategoryFilter(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              categoryFilter === tab.key
                ? "bg-[#0B314A] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Register + Workflow Detail */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        {/* Submittal Register List */}
        <div className="space-y-2.5 xl:col-span-2">
          {filteredSubmittals.map((s) => {
            const st = getSubmittalStatusMeta(s.status);
            const mustSubmitBy = computeRequiredSubmitDate(
              s.requiredOnSiteDate,
              s.reviewDays,
              s.fabricationDays
            );
            const selected = active?.id === s.id;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full rounded-2xl border p-4 text-right transition ${
                  selected
                    ? "border-amber-400 bg-amber-50/40 ring-1 ring-amber-400/40"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-extrabold text-slate-900">
                      {s.number}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      {s.specSection}
                    </span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800">
                      {s.currentRevisionNo}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badge}`}
                  >
                    {st.label}
                  </span>
                </div>
                <div className="mt-2 text-sm font-bold text-slate-900">
                  {s.title}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>{getSubmittalTypeLabel(s.type)}</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Clock className="h-3 w-3 text-amber-600" />
                    تقديم قبل:{" "}
                    {mustSubmitBy.toLocaleDateString("ar-EG")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Submittal Detail */}
        <div className="xl:col-span-3">
          {active && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 shadow-sm">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-amber-400">
                    {active.number}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                    Spec {active.specSection}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                    {active.currentRevisionNo}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getSubmittalStatusMeta(active.status).badge}`}
                  >
                    {getSubmittalStatusMeta(active.status).label}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  {active.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  المهندس المنشئ: <strong>{active.createdByName}</strong> • مقدم من:{" "}
                  <strong>{active.subcontractorName}</strong> • النوع:{" "}
                  <strong>{getSubmittalTypeLabel(active.type)}</strong>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  {active.referenceCode && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-700">
                      مرجع: {active.referenceCode}
                    </span>
                  )}
                  {active.location && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      المكان: {active.location}
                    </span>
                  )}
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    المرفقات: {active.attachmentCount}
                  </span>
                  {canAct ? (
                    <select
                      value={active.currentStageLabel}
                      onChange={(e) => updateStage(active.id, e.target.value)}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900"
                    >
                      <option value="عند المقاول">عند المقاول</option>
                      <option value="عند الاستشاري">عند الاستشاري</option>
                      <option value="عند المالك">عند المالك</option>
                      <option value="معتمد — انتهى">معتمد — انتهى</option>
                      <option value="مطلوب تعديل">مطلوب تعديل</option>
                      <option value="مرفوض">مرفوض</option>
                    </select>
                  ) : (
                    <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-900 border border-amber-200">
                      المرحلة: {active.currentStageLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Lead Time Calculator Strip */}
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div>
                  <div className="text-slate-500">التوريد المطلوب للموقع</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {new Date(active.requiredOnSiteDate).toLocaleDateString(
                      "ar-EG"
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">مدة المراجعة + التصنيع</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {active.reviewDays} + {active.fabricationDays} يوم
                  </div>
                </div>
                <div>
                  <div className="text-amber-700 font-semibold">
                    آخر موعد تقديم محسوب
                  </div>
                  <div className="mt-0.5 font-extrabold text-amber-900">
                    {computeRequiredSubmitDate(
                      active.requiredOnSiteDate,
                      active.reviewDays,
                      active.fabricationDays
                    ).toLocaleDateString("ar-EG")}
                  </div>
                </div>
              </div>

              {/* Sequential Approval Workflow */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800">
                  سلسلة الموافقين (Sequential Workflow)
                </h3>
                <div className="space-y-2.5">
                  {active.workflowSteps.map((step) => {
                    const stMeta = getSubmittalStatusMeta(step.status);
                    const isNextPending =
                      step.status === "PENDING" &&
                      active.status === "SUBMITTED" &&
                      active.workflowSteps.find((w) => w.status === "PENDING")
                        ?.id === step.id;

                    return (
                      <div
                        key={step.id}
                        className={`rounded-xl border p-3.5 ${
                          isNextPending
                            ? "border-amber-400 bg-amber-50/40"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                              {step.stepOrder}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {step.roleLabel}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {step.reviewerName}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stMeta.badge}`}
                          >
                            {stMeta.label}
                          </span>
                        </div>

                        {step.comment && (
                          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                            {step.comment}
                          </p>
                        )}

                        {isNextPending && canAct && (
                          <div className="mt-3 space-y-2 border-t border-amber-200 pt-3">
                            <input
                              value={decisionComment}
                              onChange={(e) =>
                                setDecisionComment(e.target.value)
                              }
                              placeholder="اكتب ملاحظة المراجع (اختياري)..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleDecide(active.id, step.id, "APPROVED")
                                }
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                              >
                                Approved
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleDecide(
                                    active.id,
                                    step.id,
                                    "APPROVED_AS_NOTED"
                                  )
                                }
                                className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-700"
                              >
                                Approved as Noted
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleDecide(
                                    active.id,
                                    step.id,
                                    "REVISE_AND_RESUBMIT"
                                  )
                                }
                                className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                              >
                                Revise & Resubmit
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleDecide(active.id, step.id, "REJECTED")
                                }
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                              >
                                Rejected
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resubmit Form if Revise & Resubmit or Rejected */}
              {canAct &&
                (active.status === "REVISE_AND_RESUBMIT" ||
                  active.status === "REJECTED") && (
                  <form
                    onSubmit={(e) => handleResubmit(e, active.id)}
                    className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-950">
                      <RotateCcw className="h-4 w-4" />
                      إعادة تقديم إصدار جديد (Rev{" "}
                      {(active.revisions[0]?.revIndex ?? 1) + 1}) بنفس الرقم{" "}
                      {active.number}
                    </div>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      <input
                        required
                        value={resubmitFile}
                        onChange={(e) => setResubmitFile(e.target.value)}
                        placeholder="اسم ملف الإصدار الجديد (مثل: Sample_R10_Rev2.pdf)"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono"
                      />
                      <input
                        value={resubmitNotes}
                        onChange={(e) => setResubmitNotes(e.target.value)}
                        placeholder="ملخص التعديلات المنفذة..."
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      إعادة تقديم وتكرار سلسلة الموافقات
                    </button>
                  </form>
                )}

              {/* Revision History */}
              <div>
                <h3 className="mb-2 text-xs font-extrabold text-slate-700">
                  سجل الإصدارات ({active.revisions.length})
                </h3>
                <div className="space-y-2">
                  {active.revisions.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-slate-900">
                          {r.revisionNo}
                        </span>
                        <span className="mx-2 text-slate-300">|</span>
                        {r.fileUrl ? (
                          <a
                            href={r.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono font-bold text-rose-700 underline hover:text-rose-800"
                          >
                            عرض/فتح الملف: {r.fileName}
                          </a>
                        ) : (
                          <span className="font-mono text-slate-600">
                            {r.fileName}
                          </span>
                        )}
                        {r.notes && (
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {r.notes}
                          </div>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getSubmittalStatusMeta(r.outcome).badge}`}
                      >
                        {getSubmittalStatusMeta(r.outcome).label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Submittal Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                إنشاء Submittal جديد
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  التصنيف (Submittal / IR / QC) *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as
                        | "SUBMITTAL"
                        | "IR"
                        | "QUALITY_CONTROL",
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                >
                  <option value="SUBMITTAL">Submittal (اعتماد مواد/رسومات)</option>
                  <option value="IR">IR (طلب فحص واستلام أعمال)</option>
                  <option value="QUALITY_CONTROL">Quality Control (ضبط الجودة)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المرجع (Reference Code)
                </label>
                <input
                  value={form.referenceCode}
                  onChange={(e) =>
                    setForm({ ...form, referenceCode: e.target.value })
                  }
                  placeholder="مثال: REF-STR-014"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المكان / الدور في الموقع
                </label>
                <input
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="مثال: الدور الثالث — البهو الشرقي"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المرحلة الحالية / موجود عند مين؟
                </label>
                <select
                  value={form.currentStageLabel}
                  onChange={(e) =>
                    setForm({ ...form, currentStageLabel: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="عند المقاول">عند المقاول</option>
                  <option value="عند الاستشاري">عند الاستشاري</option>
                  <option value="عند المالك">عند المالك</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  قسم المواصفات (Spec Section) *
                </label>
                <input
                  required
                  value={form.specSection}
                  onChange={(e) =>
                    setForm({ ...form, specSection: e.target.value })
                  }
                  placeholder="23 64 00"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  النوع *
                </label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="PRODUCT_DATA">Product Data (كتالوج)</option>
                  <option value="SHOP_DRAWING">Shop Drawing (رسومات تنفيذية)</option>
                  <option value="SAMPLE">Sample (عينة)</option>
                  <option value="CALCULATION">Calculation (نوتة حسابية)</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  العنوان *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="مثال: اعتماد مضخات المياه المثلجة"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-rose-700">
                  رفع ملف الاعتماد (PDF / صورة) *
                </label>
                <input
                  type="file"
                  accept=".pdf,image/*,.doc,.docx,.xls,.xlsx"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setSubUploadFile(f);
                    if (f) setForm({ ...form, fileName: f.name });
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  عدد المرفقات
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.attachmentCount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      attachmentCount: parseInt(e.target.value || "1", 10),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  مقاول الباطن
                </label>
                <select
                  value={form.subcontractorId}
                  onChange={(e) =>
                    setForm({ ...form, subcontractorId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ التوريد للموقع *
                </label>
                <input
                  type="date"
                  required
                  value={form.requiredOnSiteDate}
                  onChange={(e) =>
                    setForm({ ...form, requiredOnSiteDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    مدة المراجعة (يوم)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.reviewDays}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        reviewDays: parseInt(e.target.value || "14", 10),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    مدة التصنيع (يوم)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.fabricationDays}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        fabricationDays: parseInt(e.target.value || "30", 10),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              سيُرسل الاعتماد تلقائيًا إلى سلسلة الموافقين المبدئية ({form.reviewerIds.length} خطوات متتالية).
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white"
              >
                إنشاء وإرسال
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
