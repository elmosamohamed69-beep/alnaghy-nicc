import { Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";

export const dynamic = "force-dynamic";

export default async function TransmittalsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "transmittals", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المراسلات والمنقولات (Transmittals)"
        currentLevel={session.permissions.transmittals ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const rows = await prisma.transmittal.findMany({
    where: { projectId: session.project.id },
    orderBy: { sentAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <Send className="h-6 w-6 text-amber-600" />
          المراسلات والمنقولات (Transmittals)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          سجل رسمي بكل المراسلات والمنقولات المتبادلة بين أطراف المشروع.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">الرقم</th>
                <th className="px-4 py-3">الموضوع</th>
                <th className="px-4 py-3">من</th>
                <th className="px-4 py-3">إلى</th>
                <th className="px-4 py-3">المحتويات</th>
                <th className="px-4 py-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-extrabold text-slate-900">
                    {r.number}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">
                    {r.subject}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.fromCompany}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.toCompany}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {r.contents}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        r.status === "RECEIVED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-sky-50 text-sky-700 border-sky-200"
                      }`}
                    >
                      {r.status === "RECEIVED" ? "تم الاستلام" : "مُرسل"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
