"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Building2,
  ShieldCheck,
  Plus,
  Eye,
  CheckCircle2,
  AlertCircle,
  Lock,
} from "lucide-react";
import {
  PERMISSION_LEVELS,
  PermissionLevel,
  TOOLS,
  TOOL_CATEGORIES,
  getCompanyTypeBadge,
  getCompanyTypeLabel,
} from "@/lib/tools";

interface CompanyItem {
  id: string;
  name: string;
  type: string;
  specialty: string | null;
  email: string | null;
  phone: string | null;
  userCount: number;
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  phone: string | null;
  isSystemAdmin: boolean;
  isActive: boolean;
  company: {
    id: string;
    name: string;
    type: string;
    specialty: string | null;
  };
  permissions: Record<string, PermissionLevel>;
}

const LEVEL_SELECT_STYLE: Record<PermissionLevel, string> = {
  NONE: "bg-slate-100 text-slate-500 border-slate-200",
  READ_ONLY: "bg-sky-50 text-sky-700 border-sky-200 font-semibold",
  STANDARD: "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold",
  ADMIN: "bg-amber-50 text-amber-800 border-amber-300 font-bold",
};

export function DirectoryManager({
  projectName,
  companies: initialCompanies,
  users: initialUsers,
  canEdit,
  currentLevel,
}: {
  projectName: string;
  companies: CompanyItem[];
  users: UserItem[];
  canEdit: boolean;
  currentLevel: PermissionLevel;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"permissions" | "companies" | "users">(
    "permissions"
  );
  const [companies, setCompanies] = useState(initialCompanies);
  const [users, setUsers] = useState(initialUsers);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [savingCell, setSavingCell] = useState<string | null>(null);

  // Company form
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    name: "",
    type: "SUBCONTRACTOR",
    specialty: "",
    email: "",
    phone: "",
  });

  // User form
  const [showUserForm, setShowUserForm] = useState(false);
  const [userForm, setUserForm] = useState({
    companyId: initialCompanies[0]?.id ?? "",
    name: "",
    email: "",
    roleTitle: "",
    phone: "",
    password: "",
  });

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  async function updatePermission(
    userId: string,
    toolKey: string,
    level: PermissionLevel
  ) {
    const cellKey = `${userId}:${toolKey}`;
    setSavingCell(cellKey);
    try {
      const res = await fetch("/api/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, toolKey, level }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "تعذر تحديث الصلاحية");
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, permissions: { ...u.permissions, [toolKey]: level } }
            : u
        )
      );
      showToast("ok", "تم تحديث الصلاحية وتسجيلها في سجل التدقيق");
      router.refresh();
    } finally {
      setSavingCell(null);
    }
  }

  async function handleAddCompany(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(companyForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.error || "تعذر إضافة الشركة");
      return;
    }

    setCompanies((prev) => [
      ...prev,
      {
        id: data.id,
        name: data.name,
        type: data.type,
        specialty: data.specialty,
        email: data.email,
        phone: data.phone,
        userCount: 0,
      },
    ]);
    setCompanyForm({
      name: "",
      type: "SUBCONTRACTOR",
      specialty: "",
      email: "",
      phone: "",
    });
    setShowCompanyForm(false);
    showToast("ok", `تمت إضافة شركة "${data.name}" بنجاح`);
    router.refresh();
  }

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.error || "تعذر إضافة المستخدم");
      return;
    }

    const defaultPerms: Record<string, PermissionLevel> = {};
    for (const t of TOOLS) defaultPerms[t.key] = "NONE";

    setUsers((prev) => [
      ...prev,
      {
        id: data.id,
        name: data.name,
        email: data.email,
        roleTitle: data.roleTitle,
        phone: data.phone,
        isSystemAdmin: false,
        isActive: true,
        company: data.company,
        permissions: defaultPerms,
      },
    ]);
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === data.company.id ? { ...c, userCount: c.userCount + 1 } : c
      )
    );
    setUserForm({
      companyId: companies[0]?.id ?? "",
      name: "",
      email: "",
      roleTitle: "",
      phone: "",
      password: "",
    });
    setShowUserForm(false);
    showToast("ok", `تمت إضافة "${data.name}" بصلاحيات مبدئية None`);
    router.refresh();
  }

  async function toggleUserActive(user: UserItem) {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, isActive: !user.isActive }),
    });
    if (!res.ok) {
      showToast("err", "تعذر تحديث حالة الموظف");
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, isActive: !u.isActive } : u))
    );
    showToast(
      "ok",
      !user.isActive
        ? `تم تفعيل دخول "${user.name}"`
        : `تم إيقاف دخول "${user.name}"`
    );
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Users className="h-6 w-6 text-amber-600" />
            الدليل والصلاحيات (Directory)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            إدارة أطراف مشروع <strong>{projectName}</strong> ومصفوفة الصلاحيات الدقيقة لكل أداة على حدة.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="text-slate-500">صلاحيتك:</span>
          <span className="font-mono font-bold text-slate-900">{currentLevel}</span>
        </div>
      </div>

      {!canEdit && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-800">
          <Eye className="h-4 w-4 shrink-0" />
          وضع قراءة فقط — تعديل الشركات والمستخدمين ومصفوفة الصلاحيات يتطلب صلاحية <strong className="font-mono">ADMIN</strong> على الدليل.
        </div>
      )}

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold shadow-sm ${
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("permissions")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "permissions"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          مصفوفة الصلاحيات
        </button>
        <button
          type="button"
          onClick={() => setTab("companies")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "companies"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Building2 className="h-4 w-4" />
          الشركات ({companies.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "users"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Users className="h-4 w-4" />
          المستخدمون ({users.length})
        </button>
      </div>

      {/* TAB 1: PERMISSIONS MATRIX */}
      {tab === "permissions" && (
        <div className="space-y-4">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <span className="font-bold text-slate-700 ml-2">مستويات الصلاحية:</span>
            {PERMISSION_LEVELS.map((lvl) => (
              <span
                key={lvl.value}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${lvl.colorClass}`}
              >
                <span className="font-mono text-[11px]">{lvl.shortLabel}</span>
                <span>({lvl.label})</span>
              </span>
            ))}
          </div>

          {/* Matrix Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="sticky right-0 z-10 min-w-[210px] bg-slate-900 px-4 py-3 text-xs font-extrabold border-l border-slate-700">
                      الأداة / الوحدة
                    </th>
                    {users.map((u) => (
                      <th
                        key={u.id}
                        className="min-w-[140px] px-3 py-3 text-center border-l border-slate-800"
                      >
                        <div className="font-bold text-white truncate">
                          {u.name}
                        </div>
                        <div className="mt-0.5 text-[10px] font-normal text-slate-300 truncate">
                          {u.roleTitle}
                        </div>
                        <div className="mt-1">
                          <span className="inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-amber-300">
                            {getCompanyTypeLabel(u.company.type)}
                          </span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TOOL_CATEGORIES.map((category) => {
                    const catTools = TOOLS.filter(
                      (t) => t.category === category.key
                    );
                    return (
                      <React.Fragment key={category.key}>
                        <tr className="bg-slate-100 border-y border-slate-200">
                          <td
                            colSpan={users.length + 1}
                            className="px-4 py-2 text-[11px] font-extrabold text-slate-700"
                          >
                            {category.label}
                          </td>
                        </tr>
                        {catTools.map((tool) => (
                          <tr
                            key={tool.key}
                            className="border-b border-slate-100 hover:bg-slate-50/70"
                          >
                            <td className="sticky right-0 z-10 bg-white px-4 py-2.5 border-l border-slate-200">
                              <div className="font-bold text-slate-800">
                                {tool.label}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {tool.labelEn}
                              </div>
                            </td>
                            {users.map((u) => {
                              const level: PermissionLevel = u.isSystemAdmin
                                ? "ADMIN"
                                : u.permissions[tool.key] ?? "NONE";
                              const cellKey = `${u.id}:${tool.key}`;
                              const isSaving = savingCell === cellKey;

                              return (
                                <td
                                  key={u.id}
                                  className="px-2 py-2 text-center border-l border-slate-100"
                                >
                                  {u.isSystemAdmin ? (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                                      <Lock className="h-3 w-3" />
                                      Admin
                                    </span>
                                  ) : (
                                    <select
                                      aria-label={`${u.name} - ${tool.label}`}
                                      disabled={!canEdit || isSaving}
                                      value={level}
                                      onChange={(e) =>
                                        updatePermission(
                                          u.id,
                                          tool.key,
                                          e.target.value as PermissionLevel
                                        )
                                      }
                                      className={`w-full rounded-md border px-2 py-1 text-[11px] transition focus:outline-none focus:ring-2 focus:ring-amber-500/30 disabled:opacity-70 ${LEVEL_SELECT_STYLE[level]}`}
                                    >
                                      {PERMISSION_LEVELS.map((opt) => (
                                        <option
                                          key={opt.value}
                                          value={opt.value}
                                        >
                                          {opt.shortLabel}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPANIES */}
      {tab === "companies" && (
        <div className="space-y-4">
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowCompanyForm((s) => !s)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
                إضافة شركة
              </button>
            </div>
          )}

          {showCompanyForm && canEdit && (
            <form
              onSubmit={handleAddCompany}
              className="rounded-2xl border border-amber-200 bg-white p-5 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900">شركة جديدة</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                <input
                  required
                  placeholder="اسم الشركة *"
                  value={companyForm.name}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, name: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <select
                  value={companyForm.type}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, type: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="OWNER">المالك</option>
                  <option value="CONSULTANT">الاستشاري</option>
                  <option value="GENERAL_CONTRACTOR">المقاول العام</option>
                  <option value="SUBCONTRACTOR">مقاول باطن</option>
                </select>
                <input
                  placeholder="التخصص (مثال: ألوميتال، سباكة)"
                  value={companyForm.specialty}
                  onChange={(e) =>
                    setCompanyForm({
                      ...companyForm,
                      specialty: e.target.value,
                    })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="البريد الإلكتروني"
                  value={companyForm.email}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, email: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  placeholder="الهاتف"
                  value={companyForm.phone}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, phone: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCompanyForm(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
                >
                  حفظ الشركة
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {companies.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">{c.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {c.specialty || "عام"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getCompanyTypeBadge(c.type)}`}
                  >
                    {getCompanyTypeLabel(c.type)}
                  </span>
                </div>
                <div className="mt-4 space-y-1 text-xs text-slate-500">
                  {c.email && <div className="font-mono">{c.email}</div>}
                  {c.phone && <div className="font-mono">{c.phone}</div>}
                </div>
                <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs font-semibold text-slate-700">
                  عدد المستخدمين: {c.userCount}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: USERS */}
      {tab === "users" && (
        <div className="space-y-4">
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowUserForm((s) => !s)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
                إضافة مستخدم
              </button>
            </div>
          )}

          {showUserForm && canEdit && (
            <form
              onSubmit={handleAddUser}
              className="rounded-2xl border border-amber-200 bg-white p-5 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900">
                مستخدم جديد (يُضاف بصلاحيات مبدئية None لجميع الأدوات)
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                <select
                  required
                  value={userForm.companyId}
                  onChange={(e) =>
                    setUserForm({ ...userForm, companyId: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({getCompanyTypeLabel(c.type)})
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="الاسم الكامل *"
                  value={userForm.name}
                  onChange={(e) =>
                    setUserForm({ ...userForm, name: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  required
                  placeholder="المسمى الوظيفي *"
                  value={userForm.roleTitle}
                  onChange={(e) =>
                    setUserForm({ ...userForm, roleTitle: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="البريد الإلكتروني *"
                  value={userForm.email}
                  onChange={(e) =>
                    setUserForm({ ...userForm, email: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  placeholder="الهاتف"
                  value={userForm.phone}
                  onChange={(e) =>
                    setUserForm({ ...userForm, phone: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="كلمة مرور الدخول (افتراضي 123456)"
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({ ...userForm, password: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUserForm(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white"
                >
                  حفظ المستخدم
                </button>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-xs font-bold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">المستخدم</th>
                    <th className="px-4 py-3">المسمى الوظيفي</th>
                    <th className="px-4 py-3">الشركة</th>
                    <th className="px-4 py-3">البريد الإلكتروني</th>
                    <th className="px-4 py-3">ملخص الصلاحيات</th>
                    {canEdit && <th className="px-4 py-3 text-center">حالة الدخول</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const vals = u.isSystemAdmin
                      ? TOOLS.map(() => "ADMIN")
                      : TOOLS.map((t) => u.permissions[t.key] ?? "NONE");
                    const adminC = vals.filter((v) => v === "ADMIN").length;
                    const stdC = vals.filter((v) => v === "STANDARD").length;
                    const roC = vals.filter((v) => v === "READ_ONLY").length;

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {u.name}
                          {u.isSystemAdmin && (
                            <span className="mr-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              مدير النظام
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {u.roleTitle}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-semibold text-slate-800">
                            {u.company.name}
                          </span>
                          <span
                            className={`mr-2 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCompanyTypeBadge(u.company.type)}`}
                          >
                            {getCompanyTypeLabel(u.company.type)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">
                          {u.email}
                        </td>
                        <td className="px-4 py-3 text-[11px]">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800 border border-amber-200">
                              {adminC} Admin
                            </span>
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
                              {stdC} Standard
                            </span>
                            <span className="rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-700 border border-sky-200">
                              {roC} Read
                            </span>
                          </div>
                        </td>
                        {canEdit && (
                          <td className="px-4 py-3 text-center">
                            {u.isSystemAdmin ? (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                نشط دائمًا
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleUserActive(u)}
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border transition ${
                                  u.isActive
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700"
                                    : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-emerald-50 hover:text-emerald-700"
                                }`}
                              >
                                {u.isActive ? "نشط (إيقاف)" : "موقوف (تفعيل)"}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
