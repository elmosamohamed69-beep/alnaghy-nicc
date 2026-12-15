"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  FolderKanban,
  LayoutDashboard,
  Users,
  History,
  FileSpreadsheet,
  MessageSquareMore,
  Stamp,
  BookOpen,
  CalendarClock,
  ClipboardList,
  CheckSquare,
  AlertTriangle,
  Camera,
  CalendarDays,
  Send,
  Wallet,
  FileSignature,
  Briefcase,
  GitBranch,
  Receipt,
  ShieldCheck,
  Lock,
  Eye,
  Menu,
  X,
  UserCog,
  LogOut,
} from "lucide-react";
import {
  PermissionLevel,
  TOOL_CATEGORIES,
  TOOLS,
  getCompanyTypeLabel,
} from "@/lib/tools";
import type { SessionContext } from "@/lib/permissions";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  employees: UserCog,
  directory: Users,
  audit: History,
  drawings: FileSpreadsheet,
  rfis: MessageSquareMore,
  submittals: Stamp,
  specifications: BookOpen,
  schedule: CalendarClock,
  daily_log: ClipboardList,
  inspections: CheckSquare,
  punch_list: AlertTriangle,
  photos: Camera,
  meetings: CalendarDays,
  transmittals: Send,
  budget: Wallet,
  prime_contract: FileSignature,
  commitments: Briefcase,
  change_events: GitBranch,
  pay_applications: Receipt,
};

interface AppShellProps {
  session: SessionContext | null;
  projects: { id: string; name: string; code: string }[];
  users: {
    id: string;
    name: string;
    roleTitle: string;
    isSystemAdmin: boolean;
    company: { name: string; type: string };
  }[];
  children: React.ReactNode;
}

function PermissionMiniBadge({ level }: { level: PermissionLevel }) {
  if (level === "ADMIN") {
    return (
      <span
        title="Admin"
        className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
      >
        <ShieldCheck className="h-3 w-3" />
      </span>
    );
  }
  if (level === "READ_ONLY") {
    return (
      <span
        title="Read Only"
        className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
      >
        <Eye className="h-3 w-3" />
      </span>
    );
  }
  return null;
}

export function AppShell({
  session,
  projects,
  users,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  async function switchSession(payload: { userId?: string; projectId?: string }) {
    setSwitching(true);
    try {
      await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  const perms = session?.permissions ?? {};

  // Render /login as a clean standalone screen without sidebar/topbar
  if (pathname === "/login") {
    return <>{children}</>;
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col bg-[#0B314A] text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-md ring-2 ring-[#F39200]/40">
              <img
                src="/logo.png"
                alt="ALNAGHY - NICC"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-wide text-white truncate">
                <span className="text-[#F39200]">ALNAGHY</span> - NICC
              </div>
              <div className="text-[10px] font-semibold text-slate-300 truncate">
                للإنشاءات والمقاولات المتكاملة
              </div>
            </div>
          </Link>
          <button
            type="button"
            className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-1">
            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-[#F39200] text-[#0B314A] font-extrabold shadow-sm"
                  : "text-slate-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>لوحة المشروع</span>
            </Link>
            <Link
              href="/projects"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname === "/projects"
                  ? "bg-[#F39200] text-[#0B314A] font-extrabold shadow-sm"
                  : "text-slate-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              <FolderKanban className="h-4 w-4 shrink-0" />
              <span>إعداد المشاريع</span>
            </Link>
          </div>

          {TOOL_CATEGORIES.map((category) => {
            const visibleTools = TOOLS.filter(
              (t) =>
                t.category === category.key &&
                (perms[t.key] ?? "NONE") !== "NONE"
            );

            return (
              <div key={category.key}>
                <div className="mb-1.5 flex items-center justify-between px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <span>{category.label}</span>
                  {visibleTools.length === 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-600">
                      <Lock className="h-3 w-3" />
                      مقفل
                    </span>
                  )}
                </div>

                {visibleTools.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-800 px-3 py-2 text-[11px] text-slate-500">
                    لا توجد صلاحيات في هذا القسم
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {visibleTools.map((tool) => {
                      const Icon = ICON_MAP[tool.key] ?? FolderKanban;
                      const level = (perms[tool.key] ?? "NONE") as PermissionLevel;
                      const isActive =
                        pathname === tool.route ||
                        pathname.startsWith(tool.route + "/");

                      return (
                        <Link
                          key={tool.key}
                          href={tool.route}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                            isActive
                              ? "bg-slate-800 text-white font-semibold border-r-2 border-amber-500"
                              : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                            <span className="truncate">{tool.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {!tool.implemented && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-400 border border-slate-700">
                                م{tool.phase}
                              </span>
                            )}
                            <PermissionMiniBadge level={level} />
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Active User Footer */}
        {session && (
          <div className="border-t border-slate-800 p-3.5">
            <div className="rounded-lg bg-slate-800/80 p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-white truncate">
                  {session.user.name}
                </div>
                {session.user.isSystemAdmin && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    Admin
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                {session.user.roleTitle}
              </div>
              <div className="mt-1 text-[10px] text-slate-500 truncate">
                {session.user.company.name} ({getCompanyTypeLabel(session.user.company.type)})
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 transition hover:border-rose-500/50 hover:bg-rose-950/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                تسجيل الخروج / تبديل الدخول
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {projects.length > 0 && session && (
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
                  المشروع:
                </span>
                <select
                  aria-label="اختيار المشروع"
                  disabled={switching}
                  value={session.project.id}
                  onChange={(e) => switchSession({ projectId: e.target.value })}
                  className="max-w-[240px] truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Interactive Role Switcher for Testing Permissions */}
          {users.length > 0 && session && (
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 md:flex">
                <UserCog className="h-4 w-4 text-amber-600" />
                <span>تجربة بصلاحية:</span>
              </div>
              <select
                aria-label="تبديل المستخدم النشط لتجربة الصلاحيات"
                disabled={switching}
                value={session.user.id}
                onChange={(e) => switchSession({ userId: e.target.value })}
                className="max-w-[220px] rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-950 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.roleTitle})
                  </option>
                ))}
              </select>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
