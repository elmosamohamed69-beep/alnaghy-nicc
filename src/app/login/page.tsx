"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, AlertCircle, LogIn } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("mahmoud.elemam@alnaghy-nicc.example");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر تسجيل الدخول");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#071f30] via-[#0B314A] to-[#114466] p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logo.png"
            alt="ALNAGHY - NICC"
            className="h-28 w-auto object-contain"
          />
          <p className="mt-3 text-xs font-bold text-[#0B314A]">
            منصة إدارة المشاريع الإنشائية — تسجيل الدخول
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0B314A]">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-9 pl-3 text-sm font-mono focus:border-[#F39200] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F39200]/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0B314A]">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-9 pl-3 text-sm focus:border-[#F39200] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F39200]/25"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B314A] py-3 text-sm font-extrabold text-white transition hover:bg-[#09273b] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4 text-[#F39200]" />
            {busy ? "جارٍ الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-[#F39200]/30 bg-amber-50/70 p-3.5 text-[11px] text-[#0B314A] space-y-1">
          <div className="font-bold">حساب مدير النظام (المهندس محمود الامام):</div>
          <div className="font-mono">mahmoud.elemam@alnaghy-nicc.example</div>
          <div>
            كلمة المرور المبدئية: <strong className="font-mono">123456</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
