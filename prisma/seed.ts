import { PrismaClient } from "@prisma/client";
import { TOOLS, PermissionLevel } from "../src/lib/tools";

const prisma = new PrismaClient();

async function seedDrawingsForProject(
  projectId: string,
  users: {
    sysAdminId: string;
    siteEngineerId?: string;
    consultantId?: string;
    hvacId?: string;
  }
) {
  const existingCount = await prisma.drawing.count({ where: { projectId } });
  if (existingCount > 0) {
    console.log("Drawings already exist — skipping drawings seed.");
    return;
  }

  // 1. A-101 with TWO revisions (Rev 0 archived, Rev 1 current) — matches story!
  const a101 = await prisma.drawing.create({
    data: {
      projectId,
      number: "A-101",
      title: "المسقط الأفقي للدور الأرضي",
      discipline: "ARCHITECTURAL",
    },
  });

  const a101Rev0 = await prisma.drawingRevision.create({
    data: {
      drawingId: a101.id,
      revisionNo: "Rev 0",
      revisionIndex: 0,
      isCurrent: false,
      status: "ARCHIVED",
      fileName: "A-101_Ground_Floor_Plan_Rev0.pdf",
      fileSize: 2_450_000,
      notes: "الإصدار التعاقدي الأول (IFC) — مؤرشف بعد تعديل أبعاد العمود C4 والمدخل.",
      issuedDate: new Date("2026-02-01"),
      uploadedById: users.consultantId ?? users.sysAdminId,
    },
  });

  const a101Rev1 = await prisma.drawingRevision.create({
    data: {
      drawingId: a101.id,
      revisionNo: "Rev 1",
      revisionIndex: 1,
      isCurrent: true,
      status: "CURRENT",
      fileName: "A-101_Ground_Floor_Plan_Rev1.pdf",
      fileSize: 2_680_000,
      notes: "تعديل عرض المدخل الرئيسي وتحديث قطاع العمود C4 إلى 40×80 بالتنسيق مع الإنشائي.",
      issuedDate: new Date("2026-03-14"),
      uploadedById: users.consultantId ?? users.sysAdminId,
    },
  });

  await prisma.drawingMarkup.createMany({
    data: [
      {
        revisionId: a101Rev1.id,
        x: 34,
        y: 38,
        width: 16,
        height: 12,
        type: "CLOUD",
        note: "تعارض سابق في أبعاد العمود C4: المعماري كان 30×70 والإنشائي 40×80 — تم ربطه بـ RFI-045",
        linkedType: "RFI",
        linkedRef: "RFI-045",
        color: "#ef4444",
        createdById: users.siteEngineerId ?? users.sysAdminId,
      },
      {
        revisionId: a101Rev1.id,
        x: 68,
        y: 55,
        width: 14,
        height: 10,
        type: "PIN",
        note: "شرخ شعري ظاهر في الحائط بجوار المدخل الشرقي — مطلوب إصلاح",
        linkedType: "PUNCH_ITEM",
        linkedRef: "PUNCH-012",
        color: "#f59e0b",
        createdById: users.siteEngineerId ?? users.sysAdminId,
      },
      {
        revisionId: a101Rev0.id,
        x: 34,
        y: 38,
        width: 16,
        height: 12,
        type: "CLOUD",
        note: "العمود C4 مرسوم بأبعاد 30×70 في النسخة القديمة",
        linkedType: "RFI",
        linkedRef: "RFI-045",
        color: "#64748b",
        createdById: users.siteEngineerId ?? users.sysAdminId,
      },
    ],
  });

  // 2. S-204 Structural Columns Layout
  const s204 = await prisma.drawing.create({
    data: {
      projectId,
      number: "S-204",
      title: "لوحة محاور وأعمدة الدور الأرضي",
      discipline: "STRUCTURAL",
    },
  });

  const s204Rev0 = await prisma.drawingRevision.create({
    data: {
      drawingId: s204.id,
      revisionNo: "Rev 0",
      revisionIndex: 0,
      isCurrent: true,
      status: "CURRENT",
      fileName: "S-204_Columns_Layout_Rev0.pdf",
      fileSize: 3_120_000,
      notes: "لوحة التنفيذ المعتمدة للأعمدة — العمود C4 بأبعاد 40×80 سم.",
      issuedDate: new Date("2026-02-05"),
      uploadedById: users.consultantId ?? users.sysAdminId,
    },
  });

  await prisma.drawingMarkup.create({
    data: {
      revisionId: s204Rev0.id,
      x: 42,
      y: 44,
      width: 15,
      height: 11,
      type: "CLOUD",
      note: "مرجع التسليح للعمود C4 (40×80) — برجاء مطابقة المعماري قبل الصب",
      linkedType: "RFI",
      linkedRef: "RFI-045",
      color: "#ef4444",
      createdById: users.siteEngineerId ?? users.sysAdminId,
    },
  });

  // 3. M-301 HVAC Chilled Water
  const m301 = await prisma.drawing.create({
    data: {
      projectId,
      number: "M-301",
      title: "مخطط شبكة المياه المثلجة والـ Chiller",
      discipline: "MECHANICAL",
    },
  });

  const m301Rev0 = await prisma.drawingRevision.create({
    data: {
      drawingId: m301.id,
      revisionNo: "Rev 0",
      revisionIndex: 0,
      isCurrent: false,
      status: "ARCHIVED",
      fileName: "M-301_HVAC_Chiller_Rev0.pdf",
      fileSize: 4_100_000,
      notes: "التصميم المبدئي لغرفة الـ Chiller.",
      issuedDate: new Date("2026-02-12"),
      uploadedById: users.hvacId ?? users.sysAdminId,
    },
  });

  await prisma.drawingRevision.create({
    data: {
      drawingId: m301.id,
      revisionNo: "Rev 1",
      revisionIndex: 1,
      isCurrent: true,
      status: "CURRENT",
      fileName: "M-301_HVAC_Chiller_Rev1.pdf",
      fileSize: 4_450_000,
      notes: "تحديث قواعد التثبيت ومسارات المواسير بعد اعتماد Submittal 23 64 00.",
      issuedDate: new Date("2026-03-20"),
      uploadedById: users.hvacId ?? users.sysAdminId,
    },
  });

  // 4. E-102 Electrical Power Plan
  const e102 = await prisma.drawing.create({
    data: {
      projectId,
      number: "E-102",
      title: "توزيع القوى واللوحات الرئيسية — الدور الأول",
      discipline: "ELECTRICAL",
    },
  });

  await prisma.drawingRevision.create({
    data: {
      drawingId: e102.id,
      revisionNo: "Rev 0",
      revisionIndex: 0,
      isCurrent: true,
      status: "CURRENT",
      fileName: "E-102_Power_Distribution_Rev0.pdf",
      fileSize: 1_890_000,
      notes: "إصدار تنفيذي أول.",
      issuedDate: new Date("2026-02-22"),
      uploadedById: users.sysAdminId,
    },
  });

  // Sample download audit logs
  await prisma.drawingDownloadLog.createMany({
    data: [
      {
        revisionId: a101Rev1.id,
        userId: users.siteEngineerId ?? users.sysAdminId,
        withMarkups: true,
        downloadedAt: new Date("2026-03-16T09:15:00Z"),
      },
      {
        revisionId: m301Rev0.id,
        userId: users.hvacId ?? users.sysAdminId,
        withMarkups: false,
        downloadedAt: new Date("2026-02-15T11:30:00Z"),
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      projectId,
      userId: users.sysAdminId,
      toolKey: "drawings",
      action: "CREATE",
      entityType: "Drawing",
      details: "تمت إضافة 4 مخططات أساسية مع إصدارات سابقة مؤرشفة وتعليقات Cloud مرتبطة بـ RFI-045.",
    },
  });
}

async function main() {
  let project = await prisma.project.findUnique({
    where: { code: "TWR-2026-01" },
  });

  if (project) {
    const sysAdmin = await prisma.user.findFirst({ where: { isSystemAdmin: true } });
    const siteEng = await prisma.user.findUnique({ where: { email: "karim.site@alnaghy-nicc.example" } });
    const consultant = await prisma.user.findUnique({ where: { email: "salma@dar-eng.example" } });
    const hvac = await prisma.user.findUnique({ where: { email: "youssef@modern-ac.example" } });

    if (sysAdmin) {
      await seedDrawingsForProject(project.id, {
        sysAdminId: sysAdmin.id,
        siteEngineerId: siteEng?.id,
        consultantId: consultant?.id,
        hvacId: hvac?.id,
      });
    }
    console.log("Seed verified (existing project).");
    return;
  }

  project = await prisma.project.create({
    data: {
      name: "برج النيل الإداري والتجاري",
      code: "TWR-2026-01",
      address: "كورنيش النيل، المعادي، القاهرة",
      status: "ACTIVE",
      startDate: new Date("2026-01-15"),
      endDate: new Date("2027-12-30"),
      description:
        "مشروع برج مكون من بدرومين وأرضي و22 دور متكرر (تجاري + إداري)، شامل الأعمال الإنشائية والمعمارية والكهروميكانيكية.",
    },
  });

  const gc = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "شركة الناغي للمقاولات العامة",
      type: "GENERAL_CONTRACTOR",
      specialty: "المقاول العام وإدارة التنفيذ",
      email: "pmo@alnaghy-nicc.example",
      phone: "0100-100-2000",
    },
  });

  const owner = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "مجموعة النيل للتطوير العقاري",
      type: "OWNER",
      specialty: "المالك والمطور",
      email: "dev@nile-group.example",
      phone: "0100-300-4000",
    },
  });

  const consultant = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "مكتب دار الاستشارات الهندسية",
      type: "CONSULTANT",
      specialty: "تصميم وإشراف معماري وإنشائي وMEP",
      email: "supervision@dar-eng.example",
      phone: "0122-500-6000",
    },
  });

  const hvacSub = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "الحديثة للتكييف والتبريد",
      type: "SUBCONTRACTOR",
      specialty: "تكييف مركزي HVAC",
      email: "hvac@modern-ac.example",
      phone: "0111-700-8000",
    },
  });

  const elecSub = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "النور للأنظمة الكهربائية",
      type: "SUBCONTRACTOR",
      specialty: "كهرباء وتيار خفيف",
      email: "elec@alnour.example",
      phone: "0109-888-9999",
    },
  });

  const sysAdmin = await prisma.user.create({
    data: {
      companyId: gc.id,
      name: "م. أحمد الناغي",
      email: "ahmed.admin@alnaghy-nicc.example",
      roleTitle: "مدير النظام",
      phone: "0100-000-0001",
      isSystemAdmin: true,
    },
  });

  const projectManager = await prisma.user.create({
    data: {
      companyId: gc.id,
      name: "م. طارق محمود",
      email: "tarek.pm@alnaghy-nicc.example",
      roleTitle: "مدير المشروع",
      phone: "0100-000-0002",
    },
  });

  const siteEngineer = await prisma.user.create({
    data: {
      companyId: gc.id,
      name: "م. كريم حسن",
      email: "karim.site@alnaghy-nicc.example",
      roleTitle: "مهندس موقع",
      phone: "0100-000-0003",
    },
  });

  const consultantLead = await prisma.user.create({
    data: {
      companyId: consultant.id,
      name: "د. سلمى الشافعي",
      email: "salma@dar-eng.example",
      roleTitle: "مدير الإشراف (الاستشاري)",
      phone: "0122-000-0004",
    },
  });

  const hvacManager = await prisma.user.create({
    data: {
      companyId: hvacSub.id,
      name: "م. يوسف عادل",
      email: "youssef@modern-ac.example",
      roleTitle: "مهندس مقاول التكييف",
      phone: "0111-000-0005",
    },
  });

  const ownerRep = await prisma.user.create({
    data: {
      companyId: owner.id,
      name: "أ. خالد المنصوري",
      email: "khaled@nile-group.example",
      roleTitle: "ممثل المالك",
      phone: "0100-000-0006",
    },
  });

  const elecManager = await prisma.user.create({
    data: {
      companyId: elecSub.id,
      name: "م. عمر فتحي",
      email: "omar@alnour.example",
      roleTitle: "مهندس مقاول الكهرباء",
      phone: "0109-000-0007",
    },
  });

  async function setPermissions(
    userId: string,
    overrides: Partial<Record<string, PermissionLevel>>,
    defaultLevel: PermissionLevel = "NONE"
  ) {
    const data = TOOLS.map((tool) => ({
      projectId: project!.id,
      userId,
      toolKey: tool.key,
      level: overrides[tool.key] ?? defaultLevel,
    }));
    await prisma.toolPermission.createMany({ data });
  }

  await setPermissions(sysAdmin.id, {}, "ADMIN");

  await setPermissions(projectManager.id, {
    directory: "READ_ONLY",
    audit: "READ_ONLY",
    drawings: "ADMIN",
    rfis: "ADMIN",
    submittals: "ADMIN",
    specifications: "ADMIN",
    schedule: "ADMIN",
    daily_log: "ADMIN",
    inspections: "ADMIN",
    punch_list: "ADMIN",
    photos: "ADMIN",
    meetings: "ADMIN",
    transmittals: "ADMIN",
    budget: "READ_ONLY",
    prime_contract: "NONE",
    commitments: "READ_ONLY",
    change_events: "STANDARD",
    pay_applications: "READ_ONLY",
  });

  await setPermissions(siteEngineer.id, {
    directory: "NONE",
    audit: "NONE",
    drawings: "STANDARD",
    rfis: "STANDARD",
    submittals: "READ_ONLY",
    specifications: "READ_ONLY",
    schedule: "READ_ONLY",
    daily_log: "STANDARD",
    inspections: "STANDARD",
    punch_list: "STANDARD",
    photos: "STANDARD",
    meetings: "READ_ONLY",
    transmittals: "NONE",
    budget: "READ_ONLY",
    prime_contract: "NONE",
    commitments: "NONE",
    change_events: "NONE",
    pay_applications: "NONE",
  });

  await setPermissions(consultantLead.id, {
    directory: "READ_ONLY",
    audit: "NONE",
    drawings: "ADMIN",
    rfis: "ADMIN",
    submittals: "ADMIN",
    specifications: "ADMIN",
    schedule: "READ_ONLY",
    daily_log: "READ_ONLY",
    inspections: "ADMIN",
    punch_list: "ADMIN",
    photos: "READ_ONLY",
    meetings: "STANDARD",
    transmittals: "STANDARD",
    budget: "NONE",
    prime_contract: "READ_ONLY",
    commitments: "NONE",
    change_events: "READ_ONLY",
    pay_applications: "READ_ONLY",
  });

  await setPermissions(hvacManager.id, {
    directory: "NONE",
    audit: "NONE",
    drawings: "READ_ONLY",
    rfis: "STANDARD",
    submittals: "STANDARD",
    specifications: "READ_ONLY",
    schedule: "READ_ONLY",
    daily_log: "NONE",
    inspections: "READ_ONLY",
    punch_list: "STANDARD",
    photos: "STANDARD",
    meetings: "READ_ONLY",
    transmittals: "READ_ONLY",
    budget: "NONE",
    prime_contract: "NONE",
    commitments: "READ_ONLY",
    change_events: "NONE",
    pay_applications: "STANDARD",
  });

  await setPermissions(elecManager.id, {
    directory: "NONE",
    audit: "NONE",
    drawings: "READ_ONLY",
    rfis: "STANDARD",
    submittals: "STANDARD",
    specifications: "READ_ONLY",
    schedule: "READ_ONLY",
    daily_log: "NONE",
    inspections: "READ_ONLY",
    punch_list: "STANDARD",
    photos: "STANDARD",
    meetings: "NONE",
    transmittals: "READ_ONLY",
    budget: "NONE",
    prime_contract: "NONE",
    commitments: "READ_ONLY",
    change_events: "NONE",
    pay_applications: "STANDARD",
  });

  await setPermissions(ownerRep.id, {
    directory: "READ_ONLY",
    audit: "READ_ONLY",
    drawings: "READ_ONLY",
    rfis: "READ_ONLY",
    submittals: "STANDARD",
    specifications: "READ_ONLY",
    schedule: "READ_ONLY",
    daily_log: "READ_ONLY",
    inspections: "READ_ONLY",
    punch_list: "READ_ONLY",
    photos: "READ_ONLY",
    meetings: "READ_ONLY",
    transmittals: "READ_ONLY",
    budget: "NONE",
    prime_contract: "ADMIN",
    commitments: "NONE",
    change_events: "ADMIN",
    pay_applications: "READ_ONLY",
  });

  await prisma.auditLog.createMany({
    data: [
      {
        projectId: project.id,
        userId: sysAdmin.id,
        toolKey: "directory",
        action: "CREATE",
        entityType: "Project",
        entityId: project.id,
        details: `تم إنشاء مشروع "${project.name}" بكود ${project.code}`,
      },
      {
        projectId: project.id,
        userId: sysAdmin.id,
        toolKey: "directory",
        action: "CREATE",
        entityType: "Company",
        details: "تمت إضافة شركات المشروع: المالك، الاستشاري، المقاول العام، ومقاولي التكييف والكهرباء.",
      },
      {
        projectId: project.id,
        userId: sysAdmin.id,
        toolKey: "directory",
        action: "PERMISSION_CHANGE",
        entityType: "ToolPermission",
        details: `تم ضبط مصفوفة الصلاحيات المبدئية لعدد 7 مستخدمين عبر ${TOOLS.length} أداة.`,
      },
    ],
  });

  await seedDrawingsForProject(project.id, {
    sysAdminId: sysAdmin.id,
    siteEngineerId: siteEngineer.id,
    consultantId: consultantLead.id,
    hvacId: hvacManager.id,
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
