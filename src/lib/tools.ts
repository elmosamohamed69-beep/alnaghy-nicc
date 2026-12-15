export type PermissionLevel = "NONE" | "READ_ONLY" | "STANDARD" | "ADMIN";

export type ToolCategory = "core" | "technical" | "field" | "financial";

export interface ToolDefinition {
  key: string;
  label: string;
  labelEn: string;
  category: ToolCategory;
  description: string;
  route: string;
  phase: 1 | 2 | 3 | 4 | 5;
  implemented: boolean;
  storyHighlights: string[];
}

export const PERMISSION_LEVELS: {
  value: PermissionLevel;
  label: string;
  shortLabel: string;
  rank: number;
  colorClass: string;
}[] = [
  {
    value: "NONE",
    label: "بدون صلاحية",
    shortLabel: "None",
    rank: 0,
    colorClass: "bg-slate-100 text-slate-500 border-slate-200",
  },
  {
    value: "READ_ONLY",
    label: "قراءة فقط",
    shortLabel: "Read Only",
    rank: 1,
    colorClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    value: "STANDARD",
    label: "مستخدم قياسي",
    shortLabel: "Standard",
    rank: 2,
    colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    value: "ADMIN",
    label: "مدير الأداة",
    shortLabel: "Admin",
    rank: 3,
    colorClass: "bg-amber-50 text-amber-800 border-amber-300",
  },
];

export const PERMISSION_RANK: Record<PermissionLevel, number> = {
  NONE: 0,
  READ_ONLY: 1,
  STANDARD: 2,
  ADMIN: 3,
};

export const TOOL_CATEGORIES: { key: ToolCategory; label: string }[] = [
  { key: "core", label: "الأساس والإدارة" },
  { key: "technical", label: "المخططات والمكتب الفني" },
  { key: "field", label: "أدوات الموقع" },
  { key: "financial", label: "الإدارة المالية" },
];

export const TOOLS: ToolDefinition[] = [
  {
    key: "employees",
    label: "الموظفون والصلاحيات",
    labelEn: "Employees & Access",
    category: "core",
    description: "إدارة الموظفين، كلمات المرور، تحليلات النشاط، وتحديد مين يدخل على إيه.",
    route: "/employees",
    phase: 1,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "directory",
    label: "الدليل والشركات",
    labelEn: "Directory",
    category: "core",
    description: "إدارة الشركات (المالك، الاستشاري، الباطن)، المستخدمين، ومصفوفة الصلاحيات لكل أداة.",
    route: "/directory",
    phase: 1,
    implemented: true,
    storyHighlights: [
      "إضافة الشركات (المالك، الاستشاري، المقاول العام، مقاولي الباطن)",
      "ربط المستخدمين بشركاتهم وتحديد المسمى الوظيفي",
      "صلاحيات دقيقة لكل أداة: Admin / Standard / Read Only / None",
    ],
  },
  {
    key: "audit",
    label: "سجل التدقيق",
    labelEn: "Audit Log",
    category: "core",
    description: "تسجيل كل حركة وتعديل في المشروع والصلاحيات مع الفاعل والتوقيت.",
    route: "/audit",
    phase: 1,
    implemented: true,
    storyHighlights: [
      "توثيق إنشاء وتعديل المشاريع والشركات والمستخدمين",
      "تسجيل أي تعديل على مصفوفة الصلاحيات تلقائيًا",
    ],
  },
  {
    key: "drawings",
    label: "المخططات",
    labelEn: "Drawings",
    category: "technical",
    description: "رفع حزم PDF، استخراج الـ Title Block، إدارة الإصدارات والأرشيف، الـ Markup والمقارنة.",
    route: "/drawings",
    phase: 2,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "rfis",
    label: "طلبات الاستفسار (RFIs)",
    labelEn: "RFIs",
    category: "technical",
    description: "دورة الاستفسارات الفنية بين الموقع والمقاول العام والاستشاري مع عداد التأخير.",
    route: "/rfis",
    phase: 3,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "submittals",
    label: "الاعتمادات (Submittals)",
    labelEn: "Submittals",
    category: "technical",
    description: "اعتماد المواد والكتالوجات والـ Shop Drawings مع سلسلة موافقين وLead Time.",
    route: "/submittals",
    phase: 3,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "specifications",
    label: "المواصفات",
    labelEn: "Specifications",
    category: "technical",
    description: "تقسيم المواصفات الفنية إلى أقسام وربطها مباشرة بالـ Submittals.",
    route: "/specifications",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "schedule",
    label: "الجدول الزمني",
    labelEn: "Schedule",
    category: "technical",
    description: "استيراد ومتابعة الجدول الزمني من Primavera أو MS Project وقياس التقدم.",
    route: "/schedule",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "daily_log",
    label: "التقرير اليومي",
    labelEn: "Daily Log",
    category: "field",
    description: "الطقس، العمالة لكل مقاول، المعدات، الزيارات، الأعمال المنفذة، والحوادث.",
    route: "/daily-log",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "inspections",
    label: "الفحوصات",
    labelEn: "Inspections",
    category: "field",
    description: "قوائم فحص جاهزة (Checklists) قبل صب الخرسانة واستلام البنود مع صور.",
    route: "/inspections",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "punch_list",
    label: "الملاحظات والعيوب",
    labelEn: "Punch List",
    category: "field",
    description: "تعيين العيوب للمقاولين بموعد إصلاح وإغلاقها بصورة بعد الإصلاح.",
    route: "/punch-list",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "photos",
    label: "الصور",
    labelEn: "Photos",
    category: "field",
    description: "أرشيف صور مصنف بالألبوم والتاريخ والموقع ومرتبط بالمخططات.",
    route: "/photos",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "meetings",
    label: "الاجتماعات",
    labelEn: "Meetings",
    category: "field",
    description: "محاضر الاجتماعات وبنودها (Action Items) بمسؤول وموعد محدد.",
    route: "/meetings",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "transmittals",
    label: "المراسلات والمنقولات",
    labelEn: "Transmittals",
    category: "field",
    description: "مراسلات رسمية ومنقولات مسجلة بين المالك والاستشاري والمقاولين.",
    route: "/transmittals",
    phase: 4,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "budget",
    label: "الميزانية",
    labelEn: "Budget",
    category: "financial",
    description: "إدارة بنود الميزانية وأكواد التكلفة (Cost Codes) والتقديرات.",
    route: "/budget",
    phase: 5,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "prime_contract",
    label: "العقد الرئيسي",
    labelEn: "Prime Contract",
    category: "financial",
    description: "عقد المالك وجدول الكميات (SOV) والتعديلات المعتمدة.",
    route: "/prime-contract",
    phase: 5,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "commitments",
    label: "عقود الباطن وأوامر الشراء",
    labelEn: "Commitments",
    category: "financial",
    description: "عقود مقاولي الباطن وأوامر الشراء المربوطة ببنود الميزانية.",
    route: "/commitments",
    phase: 5,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "change_events",
    label: "أحداث وأوامر التغيير",
    labelEn: "Change Events",
    category: "financial",
    description: "تحويل التغييرات من RFIs أو طلبات المالك إلى COR ثم Change Order معتمد.",
    route: "/change-events",
    phase: 5,
    implemented: true,
    storyHighlights: [],
  },
  {
    key: "pay_applications",
    label: "المستخلصات",
    labelEn: "Pay Applications",
    category: "financial",
    description: "حساب نسب الإنجاز والاستقطاع (Retainage) والمدفوع سابقًا والمستحق شهريًا.",
    route: "/pay-applications",
    phase: 5,
    implemented: true,
    storyHighlights: [],
  },
];

export const TOOL_MAP = new Map(TOOLS.map((t) => [t.key, t]));

export function getCompanyTypeLabel(type: string): string {
  switch (type) {
    case "OWNER":
      return "المالك";
    case "CONSULTANT":
      return "الاستشاري";
    case "GENERAL_CONTRACTOR":
      return "المقاول العام";
    case "SUBCONTRACTOR":
      return "مقاول باطن";
    default:
      return type;
  }
}

export function getCompanyTypeBadge(type: string): string {
  switch (type) {
    case "OWNER":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "CONSULTANT":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "GENERAL_CONTRACTOR":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "SUBCONTRACTOR":
      return "bg-teal-50 text-teal-700 border-teal-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export function getProjectStatusLabel(status: string): string {
  switch (status) {
    case "PLANNING":
      return "تخطيط";
    case "ACTIVE":
      return "قيد التنفيذ";
    case "ON_HOLD":
      return "متوقف مؤقتًا";
    case "CLOSED":
      return "مغلق";
    default:
      return status;
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value) + " ج.م";
}
