import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Eye, Layers, ShieldCheck, ArrowRight } from "lucide-react";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { TOOL_MAP } from "@/lib/tools";
import { AccessDenied } from "@/components/AccessDenied";

export const dynamic = "force-dynamic";

export default async function ModulePreviewPage({
  params,
}: {
  params: Promise<{ toolKey: string }>;
}) {
  const { toolKey } = await params;
  const tool = TOOL_MAP.get(toolKey);
  if (!tool) notFound();

  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = session.permissions[toolKey] ?? "NONE";
  if (!hasPermission(session.permissions, toolKey, "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel={tool.label}
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700 font-mono">
              {tool.labelEn}
            </span>
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
              المرحلة {tool.phase}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {tool.label}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{tool.description}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <div className="text-slate-500">صلاحيتك على هذه الأداة</div>
          <div className="mt-1 flex items-center gap-1.5 font-extrabold text-slate-900">
            {currentLevel === "ADMIN" ? (
              <ShieldCheck className="h-4 w-4 text-amber-600" />
            ) : currentLevel === "READ_ONLY" ? (
              <Eye className="h-4 w-4 text-sky-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
            <span className="font-mono">{currentLevel}</span>
          </div>
        </div>
      </div>

      {currentLevel === "READ_ONLY" && (
        <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-800">
          <Eye className="h-4 w-4 shrink-0" />
          أنت تتصفح هذه الأداة بوضع «قراءة فقط (Read Only)» — لن يُسمح بإنشاء أو تعديل سجلات عند تفعيل الوحدة.
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Layers className="h-5 w-5 text-amber-600" />
          ما سيتم بناؤه في هذه الوحدة (حسب القصة المعمارية للمشروع)
        </h2>
        <ul className="mt-4 space-y-3">
          {tool.storyHighlights.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-800"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-bold text-slate-950">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <span className="text-xs text-slate-500">
            تم تفعيل محرك الصلاحيات لهذه الأداة بالفعل (مربوط في السيرفر والواجهة).
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <ArrowRight className="h-4 w-4" />
            العودة للوحة المشروع
          </Link>
        </div>
      </div>
    </div>
  );
}
