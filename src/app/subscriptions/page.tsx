import { getSessionContext } from "@/lib/permissions";
import { SubscriptionsClient } from "@/components/SubscriptionsClient";
import { ShieldAlert } from "lucide-react";

export default async function SubscriptionsPage() {
  const session = await getSessionContext();

  if (!session?.user.isSystemAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-lg font-extrabold text-[#0B314A]">
          غير مصرح بالوصول
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          صفحة إدارة الاشتراكات والباقات متاحة لمدير النظام فقط.
        </p>
      </div>
    );
  }

  return <SubscriptionsClient />;
}
