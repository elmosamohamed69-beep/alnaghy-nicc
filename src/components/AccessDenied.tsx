import Link from "next/link";
import { ShieldOff, ArrowRight } from "lucide-react";

export function AccessDenied({
  toolLabel,
  currentLevel = "NONE",
  requiredLevel = "READ_ONLY",
}: {
  toolLabel: string;
  currentLevel?: string;
  requiredLevel?: string;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ShieldOff className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-slate-900">غير مصرح بالوصول (403)</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        ليس لديك صلاحية للوصول إلى أداة{" "}
        <span className="font-bold text-slate-900">{toolLabel}</span>.
      </p>
      <div className="mt-4 inline-flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-2 text-xs text-slate-600 border border-slate-200">
        <span>
          صلاحيتك الحالية:{" "}
          <strong className="font-mono text-rose-600">{currentLevel}</strong>
        </span>
        <span className="text-slate-300">|</span>
        <span>
          المطلوب:{" "}
          <strong className="font-mono text-slate-800">{requiredLevel}</strong>
        </span>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        يمكنك تغيير المستخدم من أعلى الشاشة إلى مدير النظام أو تعديل مصفوفة الصلاحيات من الدليل.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <ArrowRight className="h-4 w-4" />
          العودة للوحة المشروع
        </Link>
      </div>
    </div>
  );
}
