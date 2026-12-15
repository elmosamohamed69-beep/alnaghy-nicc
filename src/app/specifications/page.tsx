import Link from "next/link";
import { BookOpen, Stamp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";

export const dynamic = "force-dynamic";

export default async function SpecificationsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "specifications", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المواصفات (Specifications)"
        currentLevel={session.permissions.specifications ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [specs, submittals] = await Promise.all([
    prisma.specSection.findMany({
      where: { projectId: session.project.id },
      orderBy: { code: "asc" },
    }),
    prisma.submittal.findMany({
      where: { projectId: session.project.id },
      select: { specSection: true, number: true },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <BookOpen className="h-6 w-6 text-amber-600" />
          المواصفات الفنية (Specifications)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          أقسام المواصفات (CSI Divisions) مربوطة مباشرة بسجل الاعتمادات (Submittals).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {specs.map((sp) => {
          const linked = submittals.filter((s) => s.specSection === sp.code);
          return (
            <div
              key={sp.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-amber-400">
                  {sp.code}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  {sp.division}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900">{sp.title}</h2>
              <p className="text-xs leading-relaxed text-slate-600">
                {sp.summary}
              </p>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                  <Stamp className="h-3.5 w-3.5 text-amber-600" />
                  الاعتمادات المرتبطة:
                </span>
                {linked.length === 0 ? (
                  <span className="text-[11px] text-slate-400">لا يوجد</span>
                ) : (
                  linked.map((l) => (
                    <Link
                      key={l.number}
                      href="/submittals"
                      className="rounded bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 border border-amber-200 hover:bg-amber-100"
                    >
                      {l.number}
                    </Link>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
