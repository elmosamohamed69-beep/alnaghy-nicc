import { CalendarClock, Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "schedule", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الجدول الزمني (Schedule)"
        currentLevel={session.permissions.schedule ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const tasks = await prisma.scheduleTask.findMany({
    where: { projectId: session.project.id },
    orderBy: { wbs: "asc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <CalendarClock className="h-6 w-6 text-amber-600" />
          الجدول الزمني (Schedule)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          مقارنة التقدم الفعلي بالمخطط (مستورد من Primavera / MS Project) وتمييز المسار الحرج.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">WBS</th>
                <th className="px-4 py-3">النشاط</th>
                <th className="px-4 py-3">المرحلة</th>
                <th className="px-4 py-3">الفترة</th>
                <th className="px-4 py-3 w-56">المخطط vs الفعلي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => {
                const behind = t.actualPct < t.plannedPct;
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-700">
                      {t.wbs}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        {t.name}
                        {t.isCritical && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            <Flame className="h-3 w-3" />
                            حرج
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {t.phase}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(t.startDate).toLocaleDateString("ar-EG")} —{" "}
                      {new Date(t.endDate).toLocaleDateString("ar-EG")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            مخطط: {t.plannedPct}%
                          </span>
                          <span
                            className={`font-bold ${
                              behind ? "text-rose-600" : "text-emerald-700"
                            }`}
                          >
                            فعلي: {t.actualPct}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{ width: `${t.actualPct}%` }}
                            className={`h-full rounded-full ${
                              behind ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
