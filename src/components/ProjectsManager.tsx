"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FolderKanban,
  Plus,
  MapPin,
  Calendar,
  Building2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { getProjectStatusLabel } from "@/lib/tools";

interface ProjectItem {
  id: string;
  name: string;
  code: string;
  address: string;
  status: string;
  startDate: string;
  endDate: string;
  description: string | null;
  companyCount: number;
  auditCount: number;
}

export function ProjectsManager({
  initialProjects,
  activeProjectId,
  isSystemAdmin,
}: {
  initialProjects: ProjectItem[];
  activeProjectId: string | null;
  isSystemAdmin: boolean;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    code: "",
    address: "",
    status: "PLANNING",
    startDate: "2027-01-01",
    endDate: "2028-12-31",
    description: "",
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إنشاء المشروع");
        return;
      }

      setProjects((prev) => [
        ...prev,
        {
          id: data.id,
          name: data.name,
          code: data.code,
          address: data.address,
          status: data.status,
          startDate: data.startDate,
          endDate: data.endDate,
          description: data.description,
          companyCount: 0,
          auditCount: 1,
        },
      ]);
      setForm({
        name: "",
        code: "",
        address: "",
        status: "PLANNING",
        startDate: "2027-01-01",
        endDate: "2028-12-31",
        description: "",
      });
      setShowForm(false);
      setSuccess(`تم إنشاء مشروع "${data.name}" بنجاح`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function activateProject(projectId: string) {
    await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });
    router.refresh();
    router.push("/");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <FolderKanban className="h-6 w-6 text-amber-600" />
            إعداد المشاريع
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            إنشاء مشروع جديد (الاسم، الكود، العنوان، التواريخ) وتبديل المشروع النشط.
          </p>
        </div>

        {isSystemAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            مشروع جديد
          </button>
        )}
      </div>

      {!isSystemAdmin && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          إنشاء أو تعديل المشاريع متاح لمدير النظام فقط. يمكنك التبديل بين المشاريع الحالية.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {showForm && isSystemAdmin && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">
            إضافة مشروع جديد
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                اسم المشروع *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: مول العاصمة التجاري"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                كود المشروع *
              </label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="TWR-2027-02"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                الحالة
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              >
                <option value="PLANNING">تخطيط</option>
                <option value="ACTIVE">قيد التنفيذ</option>
                <option value="ON_HOLD">متوقف مؤقتًا</option>
                <option value="CLOSED">مغلق</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                العنوان *
              </label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="التجمع الخامس، القاهرة الجديدة"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ البداية *
                </label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ النهاية *
                </label>
                <input
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="md:col-span-3">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                وصف مختصر
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="نطاق الأعمال وعدد الأدوار..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ..." : "حفظ المشروع"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {projects.map((p) => {
          const isActive = p.id === activeProjectId;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border bg-white p-5 transition ${
                isActive
                  ? "border-amber-400 ring-2 ring-amber-500/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-amber-400 font-mono">
                      {p.code}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {getProjectStatusLabel(p.status)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                    {p.name}
                  </h3>
                </div>
                {isActive && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                    المشروع النشط
                  </span>
                )}
              </div>

              {p.description && (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {p.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {p.address}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {new Date(p.startDate).toLocaleDateString("ar-EG")} —{" "}
                  {new Date(p.endDate).toLocaleDateString("ar-EG")}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {p.companyCount} شركات
                </span>
              </div>

              {!isActive && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => activateProject(p.id)}
                    className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    فتح هذا المشروع
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
