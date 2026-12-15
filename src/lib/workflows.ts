export function getRfiStatusMeta(status: string) {
  switch (status) {
    case "DRAFT":
      return {
        label: "مسودة (Draft)",
        badge: "bg-slate-100 text-slate-700 border-slate-200",
      };
    case "INTERNAL_REVIEW":
      return {
        label: "مراجعة مدير المشروع",
        badge: "bg-purple-50 text-purple-700 border-purple-200",
      };
    case "OPEN":
      return {
        label: "مفتوح لدى الاستشاري",
        badge: "bg-amber-50 text-amber-800 border-amber-300",
      };
    case "ANSWERED":
      return {
        label: "تم الرد (بانتظار الإغلاق)",
        badge: "bg-sky-50 text-sky-700 border-sky-200",
      };
    case "CLOSED":
      return {
        label: "مغلق (Closed)",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    default:
      return {
        label: status,
        badge: "bg-slate-100 text-slate-600 border-slate-200",
      };
  }
}

export function getRfiPriorityMeta(priority: string) {
  switch (priority) {
    case "URGENT":
      return { label: "عاجل جدًا", badge: "bg-rose-100 text-rose-800" };
    case "HIGH":
      return { label: "مرتفع", badge: "bg-amber-100 text-amber-800" };
    case "LOW":
      return { label: "منخفض", badge: "bg-slate-100 text-slate-600" };
    default:
      return { label: "عادي", badge: "bg-sky-50 text-sky-700" };
  }
}

export function getOverdueDays(dueDate: string | Date, status: string): number {
  if (status === "CLOSED") return 0;
  const due = new Date(dueDate).getTime();
  const now = Date.now();
  const diffDays = Math.floor((now - due) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

export function getSubmittalTypeLabel(type: string): string {
  switch (type) {
    case "PRODUCT_DATA":
      return "Product Data (كتالوج)";
    case "SHOP_DRAWING":
      return "Shop Drawing (رسومات تنفيذية)";
    case "SAMPLE":
      return "Sample (عينة)";
    case "CALCULATION":
      return "Calculation (نوتة حسابية)";
    default:
      return type;
  }
}

export function getSubmittalStatusMeta(status: string) {
  switch (status) {
    case "DRAFT":
      return {
        label: "مسودة",
        badge: "bg-slate-100 text-slate-700 border-slate-200",
      };
    case "INTERNAL_REVIEW":
      return {
        label: "مراجعة داخلية",
        badge: "bg-purple-50 text-purple-700 border-purple-200",
      };
    case "SUBMITTED":
      return {
        label: "مرسل للاستشاري",
        badge: "bg-sky-50 text-sky-700 border-sky-200",
      };
    case "REVISE_AND_RESUBMIT":
      return {
        label: "عدّل وأعد التقديم",
        badge: "bg-amber-50 text-amber-800 border-amber-300",
      };
    case "APPROVED":
      return {
        label: "معتمد (Approved)",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "APPROVED_AS_NOTED":
      return {
        label: "معتمد بملاحظات",
        badge: "bg-teal-50 text-teal-700 border-teal-200",
      };
    case "REJECTED":
      return {
        label: "مرفوض (Rejected)",
        badge: "bg-rose-50 text-rose-700 border-rose-200",
      };
    case "CLOSED":
      return {
        label: "مغلق / معتمد",
        badge: "bg-emerald-100 text-emerald-800 border-emerald-300",
      };
    case "PENDING":
      return {
        label: "قيد الانتظار",
        badge: "bg-slate-100 text-slate-600 border-slate-200",
      };
    default:
      return {
        label: status,
        badge: "bg-slate-100 text-slate-600 border-slate-200",
      };
  }
}

export function computeRequiredSubmitDate(
  requiredOnSiteDate: string | Date,
  reviewDays: number,
  fabricationDays: number
): Date {
  const siteMs = new Date(requiredOnSiteDate).getTime();
  const leadMs = (reviewDays + fabricationDays) * 24 * 60 * 60 * 1000;
  return new Date(siteMs - leadMs);
}
