import Link from "next/link";
import {
  Building2,
  Users,
  ShieldCheck,
  History,
  MapPin,
  Calendar,
  ArrowLeft,
  Eye,
  Lock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import {
  TOOLS,
  TOOL_CATEGORIES,
  getCompanyTypeBadge,
  getCompanyTypeLabel,
  getProjectStatusLabel,
  PermissionLevel,
} from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSessionContext();

  if (!session) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <h1 className="text-xl font-bold text-slate-900">لا توجد مشاريع بعد</h1>
        <p className="mt-2 text-sm text-slate-600">
          شغّل أمر <code className="rounded bg-slate-100 px-2 py-0.5">npm run db:seed</code> لإنشاء بيانات برج النيل التجريبية.
        </p>
      </div>
    );
  }

  const [companies, userCount, auditLogs] = await Promise.all([
    prisma.company.findMany({
      where: { projectId: session.project.id },
      include: { _count: { select: { users: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.count({
      where: { company: { projectId: session.project.id } },
    }),
    prisma.auditLog.findMany({
      where: { projectId: session.project.id },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const perms = session.permissions;
  const adminCount = Object.values(perms).filter((p) => p === "ADMIN").length;
  const readOnlyCount = Object.values(perms).filter((p) => p === "READ_ONLY").length;
  const standardCount = Object.values(perms).filter((p) => p === "STANDARD").length;
  const noneCount = Object.values(perms).filter((p) => p === "NONE").length;

  return (
    <div className="space-y-6">
      {/* Project Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-l from-[#0B314A] via-[#0B314A] to-[#124568] p-6 text-white shadow-sm border-b-4 border-[#F39200]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#F39200] px-2.5 py-0.5 text-xs font-extrabold text-[#0B314A] font-mono">
                {session.project.code}
              </span>
              <span className="rounded-md bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
                {getProjectStatusLabel(session.project.status)}
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold lg:text-3xl">
              {session.project.name}
            </h1>
            {session.project.description && (
              <p className="mt-1.5 max-w-3xl text-sm text-slate-300 leading-relaxed">
                {session.project.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-amber-400" />
                {session.project.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-amber-400" />
                {new Date(session.project.startDate).toLocaleDateString("ar-EG")} —{" "}
                {new Date(session.project.endDate).toLocaleDateString("ar-EG")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/directory"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F39200] px-4 py-2.5 text-sm font-extrabold text-[#0B314A] transition hover:bg-[#e08600]"
            >
              <ShieldCheck className="h-4 w-4" />
              مصفوفة الصلاحيات
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              بيانات المشروع
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">الشركات المشاركة</span>
            <Building2 className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {companies.length}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            مالك، استشاري، مقاول عام، باطن
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">المستخدمون</span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {userCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            موزعين بصلاحيات لكل أداة
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">أدواتك المتاحة</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {TOOLS.length - noneCount} / {TOOLS.length}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {adminCount} Admin · {standardCount} Standard · {readOnlyCount} Read
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">أدوات محجوبة عنك</span>
            <Lock className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {noneCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            بصلاحية <span className="font-mono">NONE</span> حاليًا
          </div>
        </div>
      </section>

      {/* Main Grid: Project Parties + Recent Audit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Parties */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                أطراف المشروع (Companies)
              </h2>
              <p className="text-xs text-slate-500">
                كل شركة لها مستخدموها وصلاحياتهم الدقيقة على أدوات النظام
              </p>
            </div>
            <Link
              href="/directory"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800"
            >
              إدارة الدليل
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {companies.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-amber-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">
                      {c.name}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 truncate">
                      {c.specialty || "عام"}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${getCompanyTypeBadge(c.type)}`}
                  >
                    {getCompanyTypeLabel(c.type)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{c._count.users} مستخدم</span>
                  {c.email && <span className="font-mono truncate">{c.email}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Audit */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <History className="h-4 w-4 text-amber-600" />
              آخر الأحداث
            </h2>
            <Link
              href="/audit"
              className="text-xs font-bold text-amber-700 hover:text-amber-800"
            >
              عرض الكل
            </Link>
          </div>

          <div className="space-y-3">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div className="font-semibold text-slate-800 leading-relaxed">
                  {log.details}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{log.user?.name ?? "النظام"}</span>
                  <span>
                    {new Date(log.createdAt).toLocaleString("ar-EG", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Pillars & Permission Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            خريطة أدوات النظام وصلاحياتك الحالية ({session.user.name})
          </h2>
          <p className="text-xs text-slate-500">
            جرّب تبديل المستخدم من أعلى الشاشة لمشاهدة كيف تتغير الأدوات والصلاحيات فورًا.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TOOL_CATEGORIES.map((cat) => {
            const items = TOOLS.filter((t) => t.category === cat.key);
            return (
              <div
                key={cat.key}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <h3 className="mb-3 text-xs font-extrabold text-slate-700">
                  {cat.label}
                </h3>
                <div className="space-y-2">
                  {items.map((tool) => {
                    const level = (perms[tool.key] ?? "NONE") as PermissionLevel;
                    return (
                      <Link
                        key={tool.key}
                        href={tool.route}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs transition hover:border-amber-300"
                      >
                        <span className="font-semibold text-slate-800 truncate">
                          {tool.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                            level === "ADMIN"
                              ? "bg-amber-100 text-amber-800"
                              : level === "STANDARD"
                              ? "bg-emerald-100 text-emerald-800"
                              : level === "READ_ONLY"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {level === "READ_ONLY" && <Eye className="h-3 w-3" />}
                          {level === "NONE" && <Lock className="h-3 w-3" />}
                          {level === "ADMIN" && <ShieldCheck className="h-3 w-3" />}
                          {level}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
