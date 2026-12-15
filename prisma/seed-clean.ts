import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { TOOLS } from "../src/lib/tools";

const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.create({
    data: {
      name: "المشروع الرئيسي — جاهز للإعداد",
      code: "PRJ-001",
      address: "القاهرة، مصر",
      status: "PLANNING",
      startDate: new Date(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      description: "قاعدة بيانات نظيفة ومهيأة بالكامل لاستقبال بيانات الشركات والمهندسين والمشروع.",
    },
  });

  const company = await prisma.company.create({
    data: {
      projectId: project.id,
      name: "شركة الناغي للمقاولات العامة",
      type: "GENERAL_CONTRACTOR",
      specialty: "المقاول العام وإدارة التنفيذ",
    },
  });

  const admin = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "م. محمود الامام",
      email: "mahmoud.elemam@alnaghy-nicc.example",
      passwordHash: hashPassword("123456"),
      roleTitle: "مدير النظام — الإدارة العليا",
      isSystemAdmin: true,
      isActive: true,
    },
  });

  await prisma.toolPermission.createMany({
    data: TOOLS.map((t) => ({
      projectId: project.id,
      userId: admin.id,
      toolKey: t.key,
      level: "ADMIN",
    })),
  });

  await prisma.auditLog.create({
    data: {
      projectId: project.id,
      userId: admin.id,
      toolKey: "directory",
      action: "CREATE",
      entityType: "DatabaseReset",
      details: "تم تصفير وتنقية قاعدة البيانات بالكامل وتهيئتها بالبنية العلائقية المتقدمة.",
    },
  });

  console.log("Clean enterprise database initialized successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
