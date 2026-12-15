"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserCog,
  Plus,
  Search,
  ShieldCheck,
  KeyRound,
  Trash2,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Lock,
  Unlock,
  X,
} from "lucide-react";
import {
  PERMISSION_LEVELS,
  PermissionLevel,
  TOOLS,
  TOOL_CATEGORIES,
  getCompanyTypeBadge,
  getCompanyTypeLabel,
} from "@/lib/tools";

interface EmployeeDto {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  phone: string | null;
  isSystemAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  company: { id: string; name: string; type: string };
  permissions: Record<string, PermissionLevel>;
  analytics: {
    auditActions: number;
    rfisCreated: number;
    rfisPending: number;
    submittalsCreated: number;
    lastActivityAt: string | null;
    lastActivityText: string | null;
  };
}

export function EmployeesClient({
  employees,
  companies,
  canManage,
}: {
  employees: EmployeeDto[];
  companies: { id: string; name: string; type: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [permTarget, setPermTarget] = useState<EmployeeDto | null>(null);
  const [permDraft, setPermDraft] = useState<Record<string, PermissionLevel>>({});
  const [passwordTarget, setPasswordTarget] = useState<EmployeeDto | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [analyticsTarget, setAnalyticsTarget] = useState<EmployeeDto | null>(null);

  const [createForm, setCreateForm] = useState({
    companyId: companies[0]?.id ?? "",
    name: "",
    email: "",
    roleTitle: "",
    phone: "",
    password: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (statusFilter === "ACTIVE" && !e.isActive) return false;
      if (statusFilter === "INACTIVE" && e.isActive) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.roleTitle.toLowerCase().includes(q) ||
        e.company.name.toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter]);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  function openPermissionsModal(emp: EmployeeDto) {
    const initial: Record<string, PermissionLevel> = {};
    for (const t of TOOLS) {
      initial[t.key] = emp.isSystemAdmin
        ? "ADMIN"
        : emp.permissions[t.key] ?? "NONE";
    }
    setPermDraft(initial);
    setPermTarget(emp);
  }

  function applyBulkPermission(level: PermissionLevel) {
    const next: Record<string, PermissionLevel> = {};
    for (const t of TOOLS) next[t.key] = level;
    setPermDraft(next);
  }

  async function savePermissions() {
    if (!permTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: permTarget.id, permissions: permDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "تعذر حفظ الصلاحيات");
        return;
      }
      setPermTarget(null);
      notify("ok", `تم حفظ صلاحيات الوصول للموظف "${permTarget.name}"`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "تعذر إضافة الموظف");
        return;
      }
      setShowCreate(false);
      setCreateForm({
        companyId: companies[0]?.id ?? "",
        name: "",
        email: "",
        roleTitle: "",
        phone: "",
        password: "",
      });
      notify("ok", `تمت إضافة "${data.name}" — يمكنك الآن تحديد صلاحياته من زر الصلاحيات.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: passwordTarget.id, password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "تعذر تغيير كلمة المرور");
        return;
      }
      setPasswordTarget(null);
      setNewPassword("");
      notify("ok", `تم تحديث كلمة مرور "${passwordTarget.name}" بنجاح.`);
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(emp: EmployeeDto) {
    const res = await fetch("/api/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: emp.id, isActive: !emp.isActive }),
    });
    if (res.ok) {
      notify(
        "ok",
        !emp.isActive
          ? `تم تفعيل دخول "${emp.name}"`
          : `تم إيقاف دخول "${emp.name}"`
      );
      router.refresh();
    }
  }

  async function deleteEmployee(emp: EmployeeDto) {
    const res = await fetch(`/api/employees?id=${emp.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("ok", `تم حذف حساب "${emp.name}"`);
      router.refresh();
    }
  }

  const activeCount = employees.filter((e) => e.isActive).length;
  const inactiveCount = employees.length - activeCount;
  const totalActions = employees.reduce(
    (s, e) => s + e.analytics.auditActions,
    0
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-[#0B314A]">
            <UserCog className="h-6 w-6 text-[#F39200]" />
            إدارة الموظفين وصلاحيات الوصول
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            تحكم كامل في حسابات الموظفين، كلمات المرور، تحليلات النشاط، وتحديد <strong>مين يدخل على إيه ومين ما يدخلش</strong>.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F39200] px-4 py-2.5 text-sm font-extrabold text-[#0B314A] shadow-sm transition hover:bg-[#df8500]"
          >
            <Plus className="h-4 w-4" />
            إضافة موظف جديد
          </button>
        )}
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
            toast.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          {toast.text}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">إجمالي الموظفين</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0B314A]">
            {employees.length}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="text-xs font-semibold text-emerald-800">حسابات نشطة</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-900">
            {activeCount}
          </div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="text-xs font-semibold text-rose-700">حسابات موقوفة</div>
          <div className="mt-1 text-2xl font-extrabold text-rose-800">
            {inactiveCount}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <div className="text-xs font-semibold text-amber-800">إجمالي الحركات المسجلة</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-900">
            {totalActions}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم الموظف، البريد، الوظيفة، أو الشركة..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-sm focus:border-[#F39200] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5">
          {[
            { key: "ALL", label: "الكل" },
            { key: "ACTIVE", label: "النشطون" },
            { key: "INACTIVE", label: "الموقوفون" },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() =>
                setStatusFilter(f.key as "ALL" | "ACTIVE" | "INACTIVE")
              }
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                statusFilter === f.key
                  ? "bg-[#0B314A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Employees Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-slate-200 bg-[#0B314A] text-xs font-bold text-white">
              <tr>
                <th className="px-4 py-3.5">الموظف والوظيفة</th>
                <th className="px-4 py-3.5">الشركة</th>
                <th className="px-4 py-3.5">بيانات الدخول</th>
                <th className="px-4 py-3.5">تحليل الصلاحيات والنشاط</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="px-4 py-3.5 text-center">إدارة الوصول وكلمة المرور</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((emp) => {
                const allowedCount = emp.isSystemAdmin
                  ? TOOLS.length
                  : TOOLS.filter(
                      (t) => (emp.permissions[t.key] ?? "NONE") !== "NONE"
                    ).length;
                const pct = Math.round((allowedCount / TOOLS.length) * 100);

                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">
                          {emp.name}
                        </span>
                        {emp.isSystemAdmin && (
                          <span className="rounded bg-[#F39200]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#0B314A] border border-[#F39200]">
                            مدير النظام
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {emp.roleTitle}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-bold text-slate-800">
                        {emp.company.name}
                      </div>
                      <span
                        className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCompanyTypeBadge(emp.company.type)}`}
                      >
                        {getCompanyTypeLabel(emp.company.type)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-mono text-slate-700">{emp.email}</div>
                      {emp.phone && (
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {emp.phone}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-700">
                          {allowedCount} / {TOOLS.length} أداة متاحة
                        </span>
                        <span className="font-mono text-slate-500">{pct}%</span>
                      </div>
                      <div className="mt-1 h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#F39200]"
                        />
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {emp.analytics.auditActions} حركة مسجلة
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          emp.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {emp.isActive ? "نشط" : "موقوف"}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAnalyticsTarget(emp)}
                          title="تحليلات الموظف"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <BarChart3 className="h-3.5 w-3.5 text-sky-600" />
                          تحليل
                        </button>

                        {canManage && !emp.isSystemAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openPermissionsModal(emp)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B314A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#09273b]"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-[#F39200]" />
                              الصلاحيات
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPasswordTarget(emp);
                                setNewPassword("");
                              }}
                              title="تغيير كلمة المرور"
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              كلمة السر
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(emp)}
                              title={emp.isActive ? "إيقاف الحساب" : "تفعيل الحساب"}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            >
                              {emp.isActive ? (
                                <Lock className="h-3.5 w-3.5 text-rose-600" />
                              ) : (
                                <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteEmployee(emp)}
                              title="حذف الموظف"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Employee */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B314A]">
                إضافة موظف جديد
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">الشركة *</label>
                <select
                  required
                  value={createForm.companyId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, companyId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({getCompanyTypeLabel(c.type)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">الاسم الكامل *</label>
                <input
                  required
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                  placeholder="م. محمد علي"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">المسمى الوظيفي *</label>
                <input
                  required
                  value={createForm.roleTitle}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, roleTitle: e.target.value })
                  }
                  placeholder="مهندس موقع"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">البريد الإلكتروني *</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, email: e.target.value })
                  }
                  placeholder="eng@alnaghy-nicc.example"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">كلمة المرور *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  placeholder="6 أحرف على الأقل"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">رقم الهاتف</label>
                <input
                  value={createForm.phone}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, phone: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0B314A] px-5 py-2 text-xs font-bold text-white"
              >
                حفظ الموظف
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Per-Employee Access Permissions */}
      {permTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B314A] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-extrabold">
                  صلاحيات الوصول — {permTarget.name}
                </h2>
                <p className="text-xs text-slate-300">
                  حدد بالضبط مين يدخل على إيه ومين ما يدخلش على إيه
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPermTarget(null)}
                className="rounded p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-3 text-xs">
              <span className="font-bold text-slate-700">تطبيق سريع:</span>
              <button
                type="button"
                onClick={() => applyBulkPermission("NONE")}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-600 hover:bg-slate-100"
              >
                منع الكل (None)
              </button>
              <button
                type="button"
                onClick={() => applyBulkPermission("READ_ONLY")}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-bold text-sky-700 hover:bg-sky-100"
              >
                الكل قراءة فقط
              </button>
              <button
                type="button"
                onClick={() => applyBulkPermission("STANDARD")}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100"
              >
                الكل مستخدم قياسي
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {TOOL_CATEGORIES.map((cat) => {
                const catTools = TOOLS.filter((t) => t.category === cat.key);
                return (
                  <div key={cat.key} className="space-y-2">
                    <h3 className="text-xs font-extrabold text-[#0B314A]">
                      {cat.label}
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {catTools.map((tool) => (
                        <div
                          key={tool.key}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2"
                        >
                          <span className="text-xs font-bold text-slate-800">
                            {tool.label}
                          </span>
                          <select
                            value={permDraft[tool.key] ?? "NONE"}
                            onChange={(e) =>
                              setPermDraft({
                                ...permDraft,
                                [tool.key]: e.target.value as PermissionLevel,
                              })
                            }
                            className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-bold"
                          >
                            {PERMISSION_LEVELS.map((lvl) => (
                              <option key={lvl.value} value={lvl.value}>
                                {lvl.label} ({lvl.shortLabel})
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setPermTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={savePermissions}
                className="rounded-lg bg-[#F39200] px-5 py-2 text-xs font-extrabold text-[#0B314A] hover:bg-[#df8500]"
              >
                {busy ? "جارٍ الحفظ..." : "حفظ صلاحيات الموظف"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reset Password */}
      {passwordTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handlePasswordSave}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B314A]">
                تغيير كلمة المرور — {passwordTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                كلمة المرور الجديدة (6 أحرف على الأقل)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#0B314A] px-5 py-2 text-xs font-bold text-white"
              >
                تحديث كلمة المرور
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Employee Analytics */}
      {analyticsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0B314A]">
                  تحليلات الموظف — {analyticsTarget.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {analyticsTarget.roleTitle} • {analyticsTarget.company.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAnalyticsTarget(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="text-[11px] text-slate-500">حركات مسجلة</div>
                <div className="mt-1 text-xl font-extrabold text-[#0B314A]">
                  {analyticsTarget.analytics.auditActions}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="text-[11px] text-slate-500">RFIs منشأة</div>
                <div className="mt-1 text-xl font-extrabold text-[#0B314A]">
                  {analyticsTarget.analytics.rfisCreated}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 border border-amber-200">
                <div className="text-[11px] text-amber-800">RFIs بملعبه حاليًا</div>
                <div className="mt-1 text-xl font-extrabold text-amber-900">
                  {analyticsTarget.analytics.rfisPending}
                </div>
              </div>
              <div className="rounded-xl bg-sky-50 p-3 border border-sky-200">
                <div className="text-[11px] text-sky-800">Submittals مرفوعة</div>
                <div className="mt-1 text-xl font-extrabold text-sky-900">
                  {analyticsTarget.analytics.submittalsCreated}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1 border border-slate-200">
              <div className="font-bold text-slate-700">آخر نشاط مسجل:</div>
              <div className="text-slate-600">
                {analyticsTarget.analytics.lastActivityText ?? "لا يوجد نشاط مسجل بعد."}
              </div>
              {analyticsTarget.analytics.lastActivityAt && (
                <div className="text-[10px] text-slate-400 font-mono">
                  {new Date(analyticsTarget.analytics.lastActivityAt).toLocaleString("ar-EG")}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
