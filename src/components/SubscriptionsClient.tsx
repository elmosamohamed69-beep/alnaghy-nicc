"use client";

import React, { useEffect, useState } from "react";
import {
  CreditCard,
  Plus,
  Building2,
  HardDrive,
  Users,
  FolderKanban,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  X,
} from "lucide-react";

interface OrgItem {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  maxProjects: number;
  maxUsers: number;
  maxStorageMb: number;
  expiresAt: string | null;
  notes: string | null;
  userCount: number;
  storageBytes: number;
  projects: { id: string; name: string; code: string; status: string }[];
}

interface UnassignedProject {
  id: string;
  name: string;
  code: string;
}

const PLAN_LABELS: Record<string, string> = {
  TRIAL: "تجريبية (Trial)",
  PRO: "احترافية (Pro)",
  ENTERPRISE: "مؤسسات (Enterprise)",
};

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUSPENDED: "bg-rose-50 text-rose-700 border-rose-200",
  EXPIRED: "bg-amber-50 text-amber-800 border-amber-200",
};

export function SubscriptionsClient() {
  const [orgs, setOrgs] = useState<OrgItem[]>([]);
  const [unassigned, setUnassigned] = useState<UnassignedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [plan, setPlan] = useState<"TRIAL" | "PRO" | "ENTERPRISE">("PRO");
  const [expiresAt, setExpiresAt] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/subscriptions");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر تحميل الاشتراكات");
        return;
      }
      setOrgs(data.organizations || []);
      setUnassigned(data.unassignedProjects || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug.trim().toLowerCase(),
          plan,
          expiresAt: expiresAt || null,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إنشاء الاشتراك");
        return;
      }
      setCreateOpen(false);
      setName("");
      setSlug("");
      setExpiresAt("");
      setNotes("");
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function updateOrg(id: string, patch: Record<string, unknown>) {
    setError(null);
    const res = await fetch("/api/subscriptions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "تعذر تحديث الاشتراك");
      return;
    }
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-extrabold text-[#0B314A]">
            <CreditCard className="h-6 w-6 text-[#F39200]" />
            إدارة الاشتراكات والباقات (SaaS Multi-Tenant)
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            متابعة الشركات المشتركة، حدود المشاريع والمستخدمين ومساحة التخزين، وتفعيل أو إيقاف الباقات.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-[#0B314A] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#09273b]"
        >
          <Plus className="h-4 w-4 text-[#F39200]" />
          إضافة مؤسسة / اشتراك جديد
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          جارٍ تحميل بيانات الاشتراكات...
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {orgs.map((org) => {
            const storageMb = +(org.storageBytes / (1024 * 1024)).toFixed(2);
            const storagePct = Math.min(
              100,
              Math.round((storageMb / org.maxStorageMb) * 100)
            );
            const projectsPct = Math.min(
              100,
              Math.round((org.projects.length / org.maxProjects) * 100)
            );

            return (
              <div
                key={org.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B314A]/10 text-[#0B314A]">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-[#0B314A]">
                          {org.name}
                        </h2>
                        <div className="text-[11px] font-mono text-slate-400">
                          {org.slug}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[org.status] ?? "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {org.status === "ACTIVE"
                        ? "نشط"
                        : org.status === "SUSPENDED"
                        ? "معلّق"
                        : "منتهي"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
                        <FolderKanban className="h-3.5 w-3.5 text-[#F39200]" />
                        المشاريع
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-[#0B314A]">
                        {org.projects.length} / {org.maxProjects}
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full bg-[#0B314A]"
                          style={{ width: `${projectsPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
                        <Users className="h-3.5 w-3.5 text-[#F39200]" />
                        المستخدمون
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-[#0B314A]">
                        {org.userCount} / {org.maxUsers}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
                        <HardDrive className="h-3.5 w-3.5 text-[#F39200]" />
                        التخزين (MB)
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-[#0B314A]">
                        {storageMb} / {org.maxStorageMb}
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full bg-[#F39200]"
                          style={{ width: `${storagePct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="flex items-center gap-1 font-bold text-[#0B314A]">
                      <ShieldCheck className="h-4 w-4 text-[#F39200]" />
                      الباقة: {PLAN_LABELS[org.plan] ?? org.plan}
                    </span>
                    {org.expiresAt && (
                      <span className="text-[11px] text-slate-500">
                        تنتهي في:{" "}
                        {new Date(org.expiresAt).toLocaleDateString("ar-EG")}
                      </span>
                    )}
                  </div>

                  {org.projects.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {org.projects.map((p) => (
                        <span
                          key={p.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                        >
                          {p.code} — {p.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {unassigned.length > 0 && (
                    <div className="mt-3">
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            updateOrg(org.id, { assignProjectId: e.target.value });
                          }
                        }}
                        className="w-full rounded-lg border border-dashed border-amber-300 bg-amber-50/60 px-2.5 py-1.5 text-xs font-bold text-[#0B314A]"
                      >
                        <option value="">+ ربط مشروع غير مخصص بهذه المؤسسة...</option>
                        {unassigned.map((up) => (
                          <option key={up.id} value={up.id}>
                            {up.code} — {up.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <select
                    value={org.plan}
                    onChange={(e) => updateOrg(org.id, { plan: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700"
                  >
                    <option value="TRIAL">تجريبية (Trial)</option>
                    <option value="PRO">احترافية (Pro)</option>
                    <option value="ENTERPRISE">مؤسسات (Enterprise)</option>
                  </select>

                  {org.status === "ACTIVE" ? (
                    <button
                      type="button"
                      onClick={() => updateOrg(org.id, { status: "SUSPENDED" })}
                      className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      تعليق الاشتراك
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateOrg(org.id, { status: "ACTIVE" })}
                      className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      تفعيل الاشتراك
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B314A]">
                إضافة مؤسسة / اشتراك جديد
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  اسم المؤسسة / العميل
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="شركة النهضة للمقاولات"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  المعرّف (Slug بالإنجليزية)
                </label>
                <input
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="nahda-constructions"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الباقة
                </label>
                <select
                  value={plan}
                  onChange={(e) =>
                    setPlan(e.target.value as "TRIAL" | "PRO" | "ENTERPRISE")
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="TRIAL">تجريبية (1 مشروع / 10 مستخدمين / 256MB)</option>
                  <option value="PRO">احترافية (5 مشاريع / 35 مستخدم / 2GB)</option>
                  <option value="ENTERPRISE">مؤسسات (50 مشروع / 250 مستخدم / 10GB)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ انتهاء الاشتراك (اختياري)
                </label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ملاحظات
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B314A] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                >
                  {busy ? "جارٍ الحفظ..." : "إنشاء الاشتراك"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
