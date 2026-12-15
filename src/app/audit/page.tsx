import { History, ShieldCheck, PlusCircle, Edit3, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { TOOL_MAP } from "@/lib/tools";

export const dynamic = "force-dynamic";

function ActionBadge({ action }: { action: string }) {
  switch (action) {
    case "CREATE":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
          <PlusCircle className="h-3 w-3" />
          إنشاء
        </span>
      );
    case "UPDATE":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 border border-sky-200">
          <Edit3 className="h-3 w-3" />
          تحديث
        </span>
      );
    case "PERMISSION_CHANGE":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-300">
          <ShieldCheck className="h-3 w-3" />
          تعديل صلاحية
        </span>
      );
    case "DELETE":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
          <Trash2 className="h-3 w-3" />
          حذف
        </span>
      );
    default:
      return (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
          {action}
        </span>
      );
  }
}

export default async function AuditPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = session.permissions.audit ?? "NONE";
  if (!hasPermission(session.permissions, "audit", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="سجل التدقيق"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const logs = await prisma.auditLog.findMany({
    where: { projectId: session.project.id },
    include: {
      user: { select: { name: true, roleTitle: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <History className="h-6 w-6 text-amber-600" />
          سجل التدقيق (Audit Log)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          توثيق كل عملية إنشاء وتعديل وتغيير صلاحيات في مشروع {session.project.name}.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">التاريخ والوقت</th>
                <th className="px-4 py-3">النوع</th>
                <th className="px-4 py-3">الأداة</th>
                <th className="px-4 py-3">التفاصيل</th>
                <th className="px-4 py-3">بواسطة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    لا توجد سجلات بعد.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 font-mono">
                      {new Date(log.createdAt).toLocaleString("ar-EG")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <ActionBadge action={log.action} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-700">
                      {TOOL_MAP.get(log.toolKey)?.label ?? log.toolKey}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800">
                      {log.details}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-800">
                        {log.user?.name ?? "النظام"}
                      </div>
                      {log.user?.roleTitle && (
                        <div className="text-[11px] text-slate-500">
                          {log.user.roleTitle}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
