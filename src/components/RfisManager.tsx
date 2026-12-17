"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageSquareMore,
  Plus,
  AlertTriangle,
  Clock,
  CheckCircle2,
  GitBranch,
  Send,
  RotateCcw,
  FileSpreadsheet,
  X,
  UserCheck,
} from "lucide-react";
import {
  getOverdueDays,
  getRfiPriorityMeta,
  getRfiStatusMeta,
} from "@/lib/workflows";
import { uploadProjectFile } from "@/lib/upload";
import { PermissionLevel } from "@/lib/tools";

interface RfiItem {
  id: string;
  number: string;
  title: string;
  question: string;
  officialAnswer: string | null;
  priority: string;
  status: string;
  dueDate: string;
  drawing: { id: string; number: string; title: string } | null;
  markupRef: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  costImpact: boolean;
  scheduleImpact: boolean;
  convertedToChangeEvent: boolean;
  createdBy: { id: string; name: string; roleTitle: string } | null;
  ballInCourt: { id: string; name: string; roleTitle: string } | null;
  createdAt: string;
  messages: {
    id: string;
    eventType: string;
    body: string;
    authorName: string;
    createdAt: string;
  }[];
}

export function RfisManager({
  initialRfis,
  drawings,
  users,
  canAct,
  currentLevel,
}: {
  initialRfis: RfiItem[];
  drawings: { id: string; number: string; title: string }[];
  users: { id: string; name: string; roleTitle: string }[];
  canAct: boolean;
  currentLevel: PermissionLevel;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialRfis[0]?.id ?? null
  );
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [actionText, setActionText] = useState("");
  const [targetUserId, setTargetUserId] = useState(users[0]?.id ?? "");
  const [rfiPdfFile, setRfiPdfFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    question: "",
    priority: "HIGH",
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    drawingId: drawings[0]?.id ?? "",
    markupRef: "",
    ballInCourtId: users[1]?.id ?? users[0]?.id ?? "",
    costImpact: false,
    scheduleImpact: false,
    submitToReview: true,
  });

  const filtered = useMemo(() => {
    if (statusFilter === "OVERDUE") {
      return initialRfis.filter((r) => getOverdueDays(r.dueDate, r.status) > 0);
    }
    if (statusFilter === "ALL") return initialRfis;
    return initialRfis.filter((r) => r.status === statusFilter);
  }, [initialRfis, statusFilter]);

  const activeRfi =
    initialRfis.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const overdueCount = initialRfis.filter(
    (r) => getOverdueDays(r.dueDate, r.status) > 0
  ).length;
  const openCount = initialRfis.filter((r) => r.status === "OPEN").length;
  const closedCount = initialRfis.filter((r) => r.status === "CLOSED").length;

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      let attachmentName: string | null = null;
      let attachmentUrl: string | null = null;
      if (rfiPdfFile) {
        const meta = await uploadProjectFile(rfiPdfFile);
        attachmentName = meta.fileName;
        attachmentUrl = meta.url;
      }

      const res = await fetch("/api/rfis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          attachmentName,
          attachmentUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "تعذر إنشاء الاستفسار");
        return;
      }
      setShowCreate(false);
      setRfiPdfFile(null);
      setForm({ ...form, title: "", question: "", markupRef: "" });
      setSelectedId(data.id);
      notify(`تم إنشاء ${data.number} بنجاح.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function runAction(
    rfiId: string,
    action: string,
    message?: string,
    ballInCourtId?: string
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/rfis/${rfiId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          message: message || undefined,
          ballInCourtId: ballInCourtId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "تعذر تنفيذ الإجراء");
        return;
      }
      setActionText("");
      notify("تم تحديث حالة الـ RFI وتسجيل الخطوة.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <MessageSquareMore className="h-6 w-6 text-amber-600" />
            طلبات الاستفسار (RFIs)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            متابعة دورة الـ RFI و<strong>Ball in Court</strong> وعداد الأيام المتأخرة والتحويل إلى Change Event.
          </p>
        </div>

        {canAct ? (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            RFI جديد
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
          <div className="text-xs font-semibold text-slate-500">إجمالي الطلبات</div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {initialRfis.length}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="text-xs font-semibold text-amber-800">مفتوح لدى الاستشاري</div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-900">
            {openCount}
          </div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            متأخر عن الموعد
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-rose-800">
            {overdueCount}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="text-xs font-semibold text-emerald-800">مغلق (Closed)</div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-900">
            {closedCount}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: "الكل" },
          { key: "OVERDUE", label: `متأخر (${overdueCount})` },
          { key: "DRAFT", label: "مسودة" },
          { key: "INTERNAL_REVIEW", label: "مراجعة مدير المشروع" },
          { key: "OPEN", label: "مفتوح للاستشاري" },
          { key: "ANSWERED", label: "تم الرد" },
          { key: "CLOSED", label: "مغلق" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setStatusFilter(f.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              statusFilter === f.key
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        {/* List */}
        <div className="space-y-2.5 xl:col-span-2">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              لا توجد طلبات استفسار في هذا التصنيف.
            </div>
          ) : (
            filtered.map((r) => {
              const st = getRfiStatusMeta(r.status);
              const pr = getRfiPriorityMeta(r.priority);
              const overdue = getOverdueDays(r.dueDate, r.status);
              const selected = activeRfi?.id === r.id;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full rounded-2xl border p-4 text-right transition ${
                    selected
                      ? "border-amber-400 bg-amber-50/40 shadow-sm ring-1 ring-amber-400/40"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-slate-900">
                      {r.number}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {overdue > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Clock className="h-3 w-3" />
                          متأخر {overdue} يوم
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-900 leading-snug">
                    {r.title}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className={`rounded px-1.5 py-0.5 font-bold ${pr.badge}`}>
                      {pr.label}
                    </span>
                    {r.ballInCourt && (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <UserCheck className="h-3.5 w-3.5 text-amber-600" />
                        {r.ballInCourt.name}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Detail & Actions */}
        <div className="xl:col-span-3">
          {activeRfi ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-amber-400">
                      {activeRfi.number}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getRfiStatusMeta(activeRfi.status).badge}`}
                    >
                      {getRfiStatusMeta(activeRfi.status).label}
                    </span>
                    {activeRfi.convertedToChangeEvent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 border border-purple-200">
                        <GitBranch className="h-3 w-3" />
                        تم التحويل لـ Change Event
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                    {activeRfi.title}
                  </h2>
                </div>

                {getOverdueDays(activeRfi.dueDate, activeRfi.status) > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center">
                    <div className="text-[10px] font-bold text-rose-600">
                      أيام التأخير
                    </div>
                    <div className="text-xl font-extrabold text-rose-700">
                      {getOverdueDays(activeRfi.dueDate, activeRfi.status)}
                    </div>
                  </div>
                )}
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs md:grid-cols-3">
                <div>
                  <div className="text-slate-500">الكرة في ملعب (Ball in Court)</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {activeRfi.ballInCourt?.name ?? "مغلق"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">تاريخ الرد المطلوب</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {new Date(activeRfi.dueDate).toLocaleDateString("ar-EG")}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">اللوحة المرتبطة</div>
                  <div className="mt-0.5">
                    {activeRfi.drawing ? (
                      <Link
                        href={`/drawings/${activeRfi.drawing.id}`}
                        className="inline-flex items-center gap-1 font-mono font-bold text-amber-700 hover:underline"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        {activeRfi.drawing.number}
                      </Link>
                    ) : (
                      <span className="text-slate-400">غير مرتبط</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Question */}
              <div>
                <h3 className="text-xs font-extrabold text-slate-700">السؤال الفني</h3>
                <p className="mt-1.5 rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800">
                  {activeRfi.question}
                </p>
                {activeRfi.attachmentUrl && (
                  <div className="mt-2 flex items-center gap-2">
                    <a
                      href={activeRfi.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100"
                    >
                      عرض الملف المرفق ({activeRfi.attachmentName})
                    </a>
                  </div>
                )}
              </div>

              {/* Official Answer */}
              {activeRfi.officialAnswer && (
                <div>
                  <h3 className="text-xs font-extrabold text-emerald-700">
                    الرد الرسمي للاستشاري
                  </h3>
                  <p className="mt-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm leading-relaxed text-emerald-950">
                    {activeRfi.officialAnswer}
                  </p>
                </div>
              )}

              {/* Workflow Actions */}
              {canAct && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-800">
                      تنفيذ خطوة في الدورة المستندية
                    </span>
                    <select
                      value={targetUserId}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px]"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          تحويل الكرة إلى: {u.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                    placeholder="اكتب الرد الرسمي أو الملاحظة..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />

                  <div className="flex flex-wrap gap-2">
                    {(activeRfi.status === "DRAFT" ||
                      activeRfi.status === "INTERNAL_REVIEW") && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            activeRfi.id,
                            "SEND_OPEN",
                            actionText,
                            targetUserId
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <Send className="h-3.5 w-3.5" />
                        إرسال رسمي للاستشاري (Open)
                      </button>
                    )}

                    {activeRfi.status === "OPEN" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            activeRfi.id,
                            "RESPONSE",
                            actionText,
                            targetUserId
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        إرسال الرد الرسمي
                      </button>
                    )}

                    {activeRfi.status === "ANSWERED" && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(activeRfi.id, "CLOSE", actionText)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          اعتماد الرد وإغلاق (Close)
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              activeRfi.id,
                              "REOPEN",
                              actionText,
                              targetUserId
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          إعادة فتح (غير كافٍ)
                        </button>
                      </>
                    )}

                    {!activeRfi.convertedToChangeEvent && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(activeRfi.id, "CHANGE_EVENT", actionText)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-800 hover:bg-purple-100"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        تحويل إلى Change Event
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Activity Timeline */}
              <div>
                <h3 className="mb-2.5 text-xs font-extrabold text-slate-700">
                  السجل الزمني للـ RFI
                </h3>
                <div className="space-y-2 border-r-2 border-slate-200 pr-4">
                  {activeRfi.messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="font-semibold text-slate-800">{m.body}</div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{m.authorName}</span>
                        <span>
                          {new Date(m.createdAt).toLocaleString("ar-EG")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
              اختر طلب استفسار لعرض تفاصيله ودورته المستندية.
            </div>
          )}
        </div>
      </div>

      {/* Create RFI Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                إنشاء طلب استفسار جديد (ترقيم تلقائي)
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
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  عنوان الاستفسار *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="مثال: تعارض منسوب كمرة مع مجرى التكييف"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  السؤال الفني بالتفصيل *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.question}
                  onChange={(e) =>
                    setForm({ ...form, question: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  اللوحة المرتبطة
                </label>
                <select
                  value={form.drawingId}
                  onChange={(e) =>
                    setForm({ ...form, drawingId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">بدون ربط</option>
                  {drawings.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.number} — {d.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الأولوية
                </label>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="LOW">منخفض</option>
                  <option value="NORMAL">عادي</option>
                  <option value="HIGH">مرتفع</option>
                  <option value="URGENT">عاجل جدًا</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ الرد المطلوب *
                </label>
                <input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المسؤول (Ball in Court)
                </label>
                <select
                  value={form.ballInCourtId}
                  onChange={(e) =>
                    setForm({ ...form, ballInCourtId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.roleTitle})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-bold text-rose-700">
                  إرفاق ملف PDF مع الطلب (اختياري — يُحفظ ويعرض في الموقع)
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setRfiPdfFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.costImpact}
                  onChange={(e) =>
                    setForm({ ...form, costImpact: e.target.checked })
                  }
                />
                يؤثر على التكلفة
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.scheduleImpact}
                  onChange={(e) =>
                    setForm({ ...form, scheduleImpact: e.target.checked })
                  }
                />
                يؤثر على الجدول الزمني
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.submitToReview}
                  onChange={(e) =>
                    setForm({ ...form, submitToReview: e.target.checked })
                  }
                />
                إرسال فورًا لمراجعة مدير المشروع
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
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
                إنشاء RFI
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
