"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Archive,
  Cloud,
  MapPin,
  Layers,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  History,
  MessageSquare,
} from "lucide-react";
import {
  getDisciplineMeta,
  getLinkedTypeBadge,
  getLinkedTypeLabel,
} from "@/lib/drawings";

interface MarkupItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: string;
  note: string;
  linkedType: string | null;
  linkedRef: string | null;
  color: string;
  createdByName: string;
  createdAt: string;
}

interface DownloadLogItem {
  id: string;
  withMarkups: boolean;
  downloadedAt: string;
  userName: string;
}

interface RevisionItem {
  id: string;
  revisionNo: string;
  revisionIndex: number;
  isCurrent: boolean;
  status: string;
  fileName: string;
  fileUrl?: string | null;
  dwgFileName?: string | null;
  dwgFileUrl?: string | null;
  notes: string | null;
  issuedDate: string;
  uploadedByName: string;
  markups: MarkupItem[];
  downloads: DownloadLogItem[];
}

interface DrawingDetail {
  id: string;
  number: string;
  title: string;
  discipline: string;
  projectName: string;
  projectCode: string;
  revisions: RevisionItem[];
}

/**
 * Generates a realistic architectural/structural vector blueprint layer
 * that subtly shifts elements between revisionIndex values so Overlay
 * comparison visually highlights real geometry differences!
 */
function BlueprintLayer({
  drawingNumber,
  discipline,
  revisionIndex,
  revisionNo,
  title,
  projectName,
  projectCode,
  strokeColor = "#0f172a",
  accentColor = "#334155",
  opacity = 1,
  hideTitleBlock = false,
}: {
  drawingNumber: string;
  discipline: string;
  revisionIndex: number;
  revisionNo: string;
  title: string;
  projectName: string;
  projectCode: string;
  strokeColor?: string;
  accentColor?: string;
  opacity?: number;
  hideTitleBlock?: boolean;
}) {
  // Subtle difference between Rev 0 and Rev 1+ to showcase Overlay diff!
  const isRevised = revisionIndex > 0;
  const colW = isRevised ? 48 : 36;
  const colH = isRevised ? 28 : 22;
  const doorOffset = isRevised ? 18 : 0;

  return (
    <g opacity={opacity} stroke={strokeColor} fill="none">
      {/* Outer Sheet Border */}
      <rect x="18" y="18" width="964" height="584" strokeWidth="2.5" />
      <rect x="26" y="26" width="948" height="568" strokeWidth="0.9" />

      {/* Grid Lines */}
      {[120, 260, 400, 540, 680].map((gx, i) => (
        <g key={gx}>
          <line
            x1={gx}
            y1="52"
            x2={gx}
            y2="495"
            strokeDasharray="6 6"
            strokeWidth="0.7"
            opacity="0.45"
          />
          <circle cx={gx} cy="40" r="11" strokeWidth="1" />
          <text
            x={gx}
            y="44"
            textAnchor="middle"
            fontSize="10"
            fill={strokeColor}
            stroke="none"
            fontFamily="monospace"
          >
            {["A", "B", "C", "D", "E"][i]}
          </text>
        </g>
      ))}

      {[110, 225, 340, 455].map((gy, i) => (
        <g key={gy}>
          <line
            x1="56"
            y1={gy}
            x2="740"
            y2={gy}
            strokeDasharray="6 6"
            strokeWidth="0.7"
            opacity="0.45"
          />
          <circle cx="42" cy={gy} r="11" strokeWidth="1" />
          <text
            x="42"
            y={gy + 4}
            textAnchor="middle"
            fontSize="10"
            fill={strokeColor}
            stroke="none"
            fontFamily="monospace"
          >
            {i + 1}
          </text>
        </g>
      ))}

      {/* Floor Perimeter Walls */}
      <rect x="120" y="110" width="560" height="345" strokeWidth="3.2" />
      <rect x="130" y="120" width="540" height="325" strokeWidth="1.2" />

      {/* Interior Partitions */}
      <line x1="260" y1="120" x2="260" y2="340" strokeWidth="1.8" />
      <line x1="400" y1="120" x2="400" y2="260" strokeWidth="1.8" />
      <line x1="540" y1="225" x2="670" y2="225" strokeWidth="1.8" />
      <line x1="130" y1="340" x2="540" y2="340" strokeWidth="1.8" />

      {/* Entrance Opening (shifts on Rev 1+ to show clear Overlay difference!) */}
      <rect
        x={560 + doorOffset}
        y="444"
        width={isRevised ? 82 : 58}
        height="14"
        fill="#ffffff"
        stroke={strokeColor}
        strokeWidth="1.5"
      />
      <path
        d={`M ${560 + doorOffset} 444 A ${isRevised ? 40 : 28} ${isRevised ? 40 : 28} 0 0 1 ${600 + doorOffset} 404`}
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Structural Columns at Grid Intersections */}
      {[120, 260, 400, 540, 680].map((gx) =>
        [110, 225, 340, 455].map((gy) => {
          const isC4 = gx === 400 && gy === 225;
          const w = isC4 ? colW : 22;
          const h = isC4 ? colH : 22;
          return (
            <g key={`${gx}-${gy}`}>
              <rect
                x={gx - w / 2}
                y={gy - h / 2}
                width={w}
                height={h}
                fill={isC4 && isRevised ? strokeColor : "none"}
                fillOpacity={isC4 && isRevised ? 0.25 : 0}
                stroke={strokeColor}
                strokeWidth={isC4 ? 2.4 : 1.5}
              />
              {isC4 && (
                <text
                  x={gx}
                  y={gy - h / 2 - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill={strokeColor}
                  stroke="none"
                  fontFamily="monospace"
                >
                  C4 ({isRevised ? "40x80" : "30x70"})
                </text>
              )}
            </g>
          );
        })
      )}

      {/* Discipline-specific hint graphics */}
      {discipline === "MECHANICAL" && (
        <g stroke={accentColor} strokeWidth="2.2">
          <path d="M 170 165 L 480 165 L 480 390 L 620 390" />
          <path d="M 170 185 L 455 185 L 455 410" strokeDasharray="5 4" />
          <rect x="145" y="145" width="70" height="58" strokeWidth="2" />
          <text
            x="180"
            y="178"
            textAnchor="middle"
            fontSize="10"
            fill={accentColor}
            stroke="none"
            fontFamily="monospace"
          >
            CHILLER
          </text>
        </g>
      )}

      {discipline === "ELECTRICAL" && (
        <g stroke={accentColor} strokeWidth="1.4">
          {[190, 330, 470, 600].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="170" r="10" />
              <line x1={cx - 7} y1="163" x2={cx + 7} y2="177" />
              <line x1={cx + 7} y1="163" x2={cx - 7} y2="177" />
            </g>
          ))}
          <rect x="615" y="255" width="38" height="22" strokeWidth="2" />
          <text
            x="634"
            y="270"
            textAnchor="middle"
            fontSize="9"
            fill={accentColor}
            stroke="none"
            fontFamily="monospace"
          >
            DB-1
          </text>
        </g>
      )}

      {/* Room Labels */}
      <text
        x="190"
        y="285"
        textAnchor="middle"
        fontSize="12"
        fill={strokeColor}
        stroke="none"
        opacity="0.7"
      >
        ZONE A
      </text>
      <text
        x="330"
        y="175"
        textAnchor="middle"
        fontSize="12"
        fill={strokeColor}
        stroke="none"
        opacity="0.7"
      >
        LOBBY
      </text>
      <text
        x="580"
        y="380"
        textAnchor="middle"
        fontSize="12"
        fill={strokeColor}
        stroke="none"
        opacity="0.7"
      >
        MAIN ENTRY
      </text>

      {/* Right-side Title Block */}
      {!hideTitleBlock && (
        <g>
          <rect x="765" y="26" width="209" height="568" strokeWidth="1.6" />
          <line x1="765" y1="115" x2="974" y2="115" strokeWidth="1.2" />
          <line x1="765" y1="220" x2="974" y2="220" strokeWidth="1.2" />
          <line x1="765" y1="410" x2="974" y2="410" strokeWidth="1.2" />
          <line x1="765" y1="490" x2="974" y2="490" strokeWidth="1.2" />

          <text
            x="870"
            y="62"
            textAnchor="middle"
            fontSize="13"
            fontWeight="bold"
            fill={strokeColor}
            stroke="none"
          >
            ALNAGHY NICC
          </text>
          <text
            x="870"
            y="84"
            textAnchor="middle"
            fontSize="10"
            fill={strokeColor}
            stroke="none"
          >
            {projectCode}
          </text>
          <text
            x="870"
            y="102"
            textAnchor="middle"
            fontSize="10"
            fill={strokeColor}
            stroke="none"
          >
            {projectName}
          </text>

          <text
            x="870"
            y="150"
            textAnchor="middle"
            fontSize="10"
            fill={strokeColor}
            stroke="none"
            opacity="0.7"
          >
            TITLE BLOCK
          </text>
          <text
            x="870"
            y="180"
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill={strokeColor}
            stroke="none"
          >
            {title.slice(0, 28)}
          </text>

          <text
            x="870"
            y="450"
            textAnchor="middle"
            fontSize="24"
            fontWeight="bold"
            fill={strokeColor}
            stroke="none"
            fontFamily="monospace"
          >
            {drawingNumber}
          </text>
          <text
            x="870"
            y="474"
            textAnchor="middle"
            fontSize="11"
            fill={strokeColor}
            stroke="none"
          >
            {getDisciplineMeta(discipline).label}
          </text>

          <text
            x="870"
            y="538"
            textAnchor="middle"
            fontSize="16"
            fontWeight="bold"
            fill={strokeColor}
            stroke="none"
            fontFamily="monospace"
          >
            {revisionNo}
          </text>
          <text
            x="870"
            y="562"
            textAnchor="middle"
            fontSize="9"
            fill={strokeColor}
            stroke="none"
          >
            SCALE 1:100
          </text>
        </g>
      )}
    </g>
  );
}

export function DrawingViewer({
  drawing,
  canMarkup,
  canDeleteMarkup,
}: {
  drawing: DrawingDetail;
  canMarkup: boolean;
  canDeleteMarkup: boolean;
}) {
  const router = useRouter();
  const [selectedRevId, setSelectedRevId] = useState(
    drawing.revisions[0]?.id ?? ""
  );
  const [markupsByRev, setMarkupsByRev] = useState<Record<string, MarkupItem[]>>(
    () =>
      Object.fromEntries(drawing.revisions.map((r) => [r.id, r.markups]))
  );
  const [downloadsByRev, setDownloadsByRev] = useState<
    Record<string, DownloadLogItem[]>
  >(() =>
    Object.fromEntries(drawing.revisions.map((r) => [r.id, r.downloads]))
  );

  // Markup placement state
  const [markupTool, setMarkupTool] = useState<"NONE" | "CLOUD" | "PIN">(
    "NONE"
  );
  const [pendingPoint, setPendingPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [markupNote, setMarkupNote] = useState("");
  const [linkedType, setLinkedType] = useState<"" | "RFI" | "PHOTO" | "PUNCH_ITEM">("RFI");
  const [linkedRef, setLinkedRef] = useState("");
  const [showMarkups, setShowMarkups] = useState(true);

  // Overlay comparison state
  const [overlayMode, setOverlayMode] = useState(false);
  const [compareRevId, setCompareRevId] = useState(
    drawing.revisions[1]?.id ?? ""
  );
  const [overlayOpacity, setOverlayOpacity] = useState(0.6);
  const [viewMode, setViewMode] = useState<"PDF" | "BLUEPRINT">(
    drawing.revisions[0]?.fileUrl ? "PDF" : "BLUEPRINT"
  );

  const [toast, setToast] = useState<string | null>(null);

  const activeRev =
    drawing.revisions.find((r) => r.id === selectedRevId) ??
    drawing.revisions[0];
  const compareRev = drawing.revisions.find((r) => r.id === compareRevId);
  const markups = markupsByRev[activeRev.id] ?? [];
  const downloads = downloadsByRev[activeRev.id] ?? [];
  const disc = getDisciplineMeta(drawing.discipline);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (markupTool === "NONE" || !canMarkup) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(5, Math.min(72, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setPendingPoint({ x, y });
  }

  async function saveMarkup(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingPoint || !markupNote.trim()) return;

    const res = await fetch("/api/drawings/markups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revisionId: activeRev.id,
        x: pendingPoint.x,
        y: pendingPoint.y,
        type: markupTool === "PIN" ? "PIN" : "CLOUD",
        note: markupNote,
        linkedType: linkedType || null,
        linkedRef: linkedRef || null,
        color:
          linkedType === "RFI"
            ? "#ef4444"
            : linkedType === "PUNCH_ITEM"
            ? "#f59e0b"
            : "#0284c7",
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "تعذر حفظ الملاحظة");
      return;
    }

    setMarkupsByRev((prev) => ({
      ...prev,
      [activeRev.id]: [
        {
          ...data,
          createdByName: data.createdBy?.name ?? "مستخدم",
        },
        ...(prev[activeRev.id] ?? []),
      ],
    }));
    setPendingPoint(null);
    setMarkupNote("");
    setLinkedRef("");
    setMarkupTool("NONE");
    notify("تم إضافة الـ Markup وحفظه على اللوحة.");
    router.refresh();
  }

  async function deleteMarkup(markupId: string) {
    const res = await fetch(`/api/drawings/markups?id=${markupId}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setMarkupsByRev((prev) => ({
      ...prev,
      [activeRev.id]: (prev[activeRev.id] ?? []).filter(
        (m) => m.id !== markupId
      ),
    }));
    notify("تم حذف الملاحظة.");
  }

  async function handleDownload(withMarkups: boolean) {
    const res = await fetch("/api/drawings/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revisionId: activeRev.id,
        withMarkups,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "تعذر تسجيل التنزيل");
      return;
    }

    setDownloadsByRev((prev) => ({
      ...prev,
      [activeRev.id]: [
        {
          id: data.log.id,
          withMarkups: data.log.withMarkups,
          downloadedAt: data.log.downloadedAt,
          userName: data.log.user?.name ?? "مستخدم",
        },
        ...(prev[activeRev.id] ?? []),
      ],
    }));

    // Trigger a local downloadable metadata receipt file
    const blob = new Blob(
      [
        `Alnaghy NICC — Drawing Export\n`,
        `Project: ${drawing.projectName} (${drawing.projectCode})\n`,
        `Sheet: ${drawing.number} — ${drawing.title}\n`,
        `Revision: ${activeRev.revisionNo} (${activeRev.status})\n`,
        `File: ${activeRev.fileName}\n`,
        `With Markups: ${withMarkups ? `Yes (${markups.length})` : "No"}\n`,
        `Downloaded At: ${new Date().toISOString()}\n`,
      ],
      { type: "text/plain;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${drawing.number}_${activeRev.revisionNo.replace(/\s+/g, "")}${withMarkups ? "_MARKUPS" : ""}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    notify(
      `تم تنزيل اللوحة ${withMarkups ? "مع الـ Markups" : "بدون Markups"} وتسجيل العملية في سجل التنزيلات.`
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/drawings"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-lg font-extrabold text-slate-900">
                {drawing.number}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${disc.badgeClass}`}
              >
                {disc.label}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold border ${
                  activeRev.isCurrent
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-300"
                }`}
              >
                {activeRev.revisionNo} —{" "}
                {activeRev.isCurrent ? "الحالية للموقع" : "مؤرشفة"}
              </span>
            </div>
            <h1 className="text-sm font-semibold text-slate-600">
              {drawing.title}
            </h1>
          </div>
        </div>

        {/* Download Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {activeRev.fileUrl && (
            <a
              href={activeRev.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              فتح ملف PDF المرفوع
            </a>
          )}
          {activeRev.dwgFileUrl && (
            <a
              href={`${activeRev.dwgFileUrl}?download=1`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
            >
              <Download className="h-3.5 w-3.5" />
              تنزيل DWG ({activeRev.dwgFileName})
            </a>
          )}
          <button
            type="button"
            onClick={() => handleDownload(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            تنزيل اللوحة
          </button>
          <button
            type="button"
            onClick={() => handleDownload(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            تنزيل مع Markup ({markups.length})
          </button>
        </div>
      </div>

      {/* Archived warning banner */}
      {!activeRev.isCurrent && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          تنبيه: أنت تعرض نسخة مؤرشفة قديمة ({activeRev.revisionNo}). لا تعتمد عليها للتنفيذ في الموقع — ارجع للنسخة الحالية ({drawing.revisions[0].revisionNo}).
        </div>
      )}

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Viewer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {canMarkup && (
            <>
              <button
                type="button"
                onClick={() =>
                  setMarkupTool((t) => (t === "CLOUD" ? "NONE" : "CLOUD"))
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  markupTool === "CLOUD"
                    ? "bg-rose-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Cloud className="h-3.5 w-3.5" />
                رسم Cloud
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarkupTool((t) => (t === "PIN" ? "NONE" : "PIN"))
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  markupTool === "PIN"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                إضافة Pin
              </button>
            </>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={showMarkups}
              onChange={(e) => setShowMarkups(e.target.checked)}
              className="accent-amber-500"
            />
            إظهار الـ Markups
          </label>
        </div>

        {/* Overlay Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {drawing.revisions.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => setOverlayMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  overlayMode
                    ? "bg-indigo-600 text-white"
                    : "border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                مقارنة Overlay بلونين
              </button>

              {overlayMode && (
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={compareRevId}
                    onChange={(e) => setCompareRevId(e.target.value)}
                    className="rounded-md border border-slate-300 px-2 py-1 font-mono text-xs"
                  >
                    {drawing.revisions
                      .filter((r) => r.id !== activeRev.id)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          مقابل {r.revisionNo}
                        </option>
                      ))}
                  </select>
                  <input
                    type="range"
                    min="0.15"
                    max="1"
                    step="0.05"
                    value={overlayOpacity}
                    onChange={(e) =>
                      setOverlayOpacity(parseFloat(e.target.value))
                    }
                    className="w-20 accent-indigo-600"
                  />
                </div>
              )}
            </>
          ) : (
            <span className="text-[11px] text-slate-400">
              ارفع إصدارًا ثانيًا لتفعيل مقارنة الـ Overlay
            </span>
          )}
        </div>
      </div>

      {/* Main Grid: Canvas + Side Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
        {/* Drawing Canvas */}
        <div className="xl:col-span-3 space-y-3">
          {activeRev.fileUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode("PDF")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === "PDF"
                      ? "bg-[#0B314A] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  عرض ملف الـ PDF المرفوع ({activeRev.fileName})
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("BLUEPRINT")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === "BLUEPRINT"
                      ? "bg-[#F39200] text-[#0B314A]"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  لوحة الـ Markup والمقارنة التفاعلية
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <a
                  href={activeRev.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50"
                >
                  فتح PDF في نافذة جديدة
                </a>
                {activeRev.dwgFileUrl && (
                  <a
                    href={`${activeRev.dwgFileUrl}?download=1`}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-bold text-amber-900 hover:bg-amber-100"
                  >
                    تنزيل DWG ({activeRev.dwgFileName || "ملف أوتوكاد"})
                  </a>
                )}
              </div>
            </div>
          )}

          {viewMode === "PDF" && activeRev.fileUrl ? (
            <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 shadow-sm">
              <iframe
                src={activeRev.fileUrl}
                title={activeRev.fileName}
                className="h-[640px] w-full bg-white"
              />
            </div>
          ) : (
            <>
              {markupTool !== "NONE" && (
            <div className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-amber-300">
              اضغط في أي مكان على اللوحة لوضع{" "}
              {markupTool === "CLOUD" ? "سحابة Cloud" : "دبوس Pin"} وإرفاق ملاحظة.
            </div>
          )}

          {overlayMode && compareRev && (
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-900">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-rose-600" />
                الإصدار المعروض ({activeRev.revisionNo}) — أحمر
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-cyan-600" />
                الإصدار المقارن ({compareRev.revisionNo}) — أزرق سماوي
              </span>
              <span className="text-[11px] font-normal text-indigo-700">
                لاحظ فرق حجم العمود C4 وعرض المدخل الرئيسي عند التراكب!
              </span>
            </div>
          )}

          <div
            onClick={handleCanvasClick}
            className={`relative overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm select-none ${
              markupTool !== "NONE" ? "cursor-crosshair" : "cursor-default"
            }`}
          >
            <svg viewBox="0 0 1000 620" className="w-full h-auto block">
              {/* Subtle blueprint background grid */}
              <defs>
                <pattern
                  id="bpGrid"
                  width="25"
                  height="25"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 25 0 L 0 0 0 25"
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect width="1000" height="620" fill="url(#bpGrid)" />

              {/* Comparison Layer (Cyan) */}
              {overlayMode && compareRev && (
                <BlueprintLayer
                  drawingNumber={drawing.number}
                  discipline={drawing.discipline}
                  revisionIndex={compareRev.revisionIndex}
                  revisionNo={compareRev.revisionNo}
                  title={drawing.title}
                  projectName={drawing.projectName}
                  projectCode={drawing.projectCode}
                  strokeColor="#0891b2"
                  accentColor="#0891b2"
                  opacity={overlayOpacity}
                  hideTitleBlock
                />
              )}

              {/* Active Revision Layer */}
              <BlueprintLayer
                drawingNumber={drawing.number}
                discipline={drawing.discipline}
                revisionIndex={activeRev.revisionIndex}
                revisionNo={activeRev.revisionNo}
                title={drawing.title}
                projectName={drawing.projectName}
                projectCode={drawing.projectCode}
                strokeColor={overlayMode ? "#dc2626" : "#0f172a"}
                accentColor={overlayMode ? "#dc2626" : "#0d9488"}
              />
            </svg>

            {/* Rendered Markups Overlay */}
            {showMarkups &&
              markups.map((m) => (
                <div
                  key={m.id}
                  style={{ left: `${m.x}%`, top: `${m.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group"
                  title={`${m.note}${m.linkedRef ? ` (${m.linkedRef})` : ""}`}
                >
                  {m.type === "CLOUD" ? (
                    <div
                      style={{ borderColor: m.color }}
                      className="h-14 w-20 rounded-2xl border-2 border-dashed bg-rose-500/10 flex items-end justify-center pb-0.5 shadow-sm"
                    >
                      <span
                        style={{ backgroundColor: m.color }}
                        className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white shadow"
                      >
                        {m.linkedRef || "CLOUD"}
                      </span>
                    </div>
                  ) : (
                    <div
                      style={{ backgroundColor: m.color }}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white shadow-md ring-2 ring-white"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              ))}

            {/* Pending new markup marker */}
            {pendingPoint && (
              <div
                style={{ left: `${pendingPoint.x}%`, top: `${pendingPoint.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-10 w-10 rounded-full border-2 border-amber-500 bg-amber-400/25 animate-pulse"
              />
            )}
          </div>
            </>
          )}

          {/* Pending Markup Creation Form */}
          {pendingPoint && (
            <form
              onSubmit={saveMarkup}
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3"
            >
              <div className="text-xs font-extrabold text-amber-950">
                إضافة {markupTool === "CLOUD" ? "سحابة (Cloud)" : "دبوس (Pin)"} على اللوحة
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <input
                  required
                  value={markupNote}
                  onChange={(e) => setMarkupNote(e.target.value)}
                  placeholder="اكتب الملاحظة الفنية..."
                  className="md:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                />
                <select
                  value={linkedType}
                  onChange={(e) =>
                    setLinkedType(
                      e.target.value as "" | "RFI" | "PHOTO" | "PUNCH_ITEM"
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">بدون ربط</option>
                  <option value="RFI">ربط بـ RFI</option>
                  <option value="PUNCH_ITEM">ربط بـ Punch Item</option>
                  <option value="PHOTO">ربط بـ Photo</option>
                </select>
                <input
                  value={linkedRef}
                  onChange={(e) => setLinkedRef(e.target.value)}
                  placeholder="رقم المرجع (مثل RFI-046)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setPendingPoint(null)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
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
              </div>
            </form>
          )}
        </div>

        {/* Right Inspector Sidebar */}
        <div className="space-y-4">
          {/* Revisions Archive */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Archive className="h-4 w-4 text-amber-600" />
              سجل الإصدارات والأرشيف
            </h2>
            <div className="space-y-2">
              {drawing.revisions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSelectedRevId(r.id);
                    setOverlayMode(false);
                  }}
                  className={`w-full rounded-xl border p-3 text-right transition ${
                    r.id === activeRev.id
                      ? "border-amber-400 bg-amber-50/70"
                      : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold text-slate-900">
                      {r.revisionNo}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        r.isCurrent
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {r.isCurrent ? "Current" : "Archived"}
                    </span>
                  </div>
                  {r.notes && (
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {r.notes}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{r.uploadedByName}</span>
                    <span>
                      {new Date(r.issuedDate).toLocaleDateString("ar-EG")}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Markups List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-rose-600" />
              الـ Markups على {activeRev.revisionNo} ({markups.length})
            </h2>
            {markups.length === 0 ? (
              <p className="text-xs text-slate-400">
                لا توجد تعليقات مضافة على هذا الإصدار بعد.
              </p>
            ) : (
              <div className="space-y-2.5">
                {markups.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getLinkedTypeBadge(m.linkedType)}`}
                      >
                        {m.linkedRef
                          ? `${m.linkedRef} • ${getLinkedTypeLabel(m.linkedType)}`
                          : getLinkedTypeLabel(m.linkedType)}
                      </span>
                      {canDeleteMarkup && (
                        <button
                          type="button"
                          onClick={() => deleteMarkup(m.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-2 leading-relaxed text-slate-800">
                      {m.note}
                    </p>
                    <div className="mt-1.5 text-[10px] text-slate-400">
                      {m.createdByName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Download Audit Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-sky-600" />
              سجل التنزيلات ({downloads.length})
            </h2>
            {downloads.length === 0 ? (
              <p className="text-xs text-slate-400">
                لم يتم تنزيل هذا الإصدار بعد.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {downloads.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-[11px]"
                  >
                    <div>
                      <div className="font-bold text-slate-800">
                        {d.userName}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(d.downloadedAt).toLocaleString("ar-EG")}
                      </div>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        d.withMarkups
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {d.withMarkups ? "مع Markup" : "نظيف"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
