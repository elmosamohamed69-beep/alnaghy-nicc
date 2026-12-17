import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createProjectSchema = z.object({
  name: z.string().min(2, "اسم المشروع مطلوب"),
  code: z.string().min(2, "كود المشروع مطلوب"),
  address: z.string().min(2, "العنوان مطلوب"),
  status: z.enum(["PLANNING", "ACTIVE", "ON_HOLD", "CLOSED"]).default("ACTIVE"),
  startDate: z.string().min(1, "تاريخ البداية مطلوب"),
  endDate: z.string().min(1, "تاريخ النهاية مطلوب"),
  description: z.string().optional(),
  organizationId: z.string().optional(),
});

export async function GET() {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const projects = await prisma.project.findMany({
    where: session.user.isSystemAdmin
      ? undefined
      : {
          OR: [
            { companies: { some: { id: session.user.company.id } } },
            {
              permissions: {
                some: {
                  userId: session.user.id,
                  level: { not: "NONE" },
                },
              },
            },
          ],
        },
    orderBy: { createdAt: "asc" },
    include: {
      organization: { select: { id: true, name: true, plan: true, status: true } },
      _count: { select: { companies: true, auditLogs: true } },
    },
  });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  const session = await getSessionContext();
  if (!session?.user.isSystemAdmin) {
    return NextResponse.json(
      { error: "إنشاء مشروع جديد متاح لمدير النظام فقط." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const exists = await prisma.project.findUnique({ where: { code: data.code } });
  if (exists) {
    return NextResponse.json(
      { error: "كود المشروع مستخدم بالفعل" },
      { status: 409 }
    );
  }

  const orgId = data.organizationId || session.project.organization?.id || null;
  if (orgId) {
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: { _count: { select: { projects: true } } },
    });
    if (org && org._count.projects >= org.maxProjects) {
      return NextResponse.json(
        {
          error: `تم الوصول للحد الأقصى للمشاريع في باقة "${org.name}" (${org.maxProjects} مشاريع). يرجى ترقية الباقة.`,
        },
        { status: 403 }
      );
    }
  }

  const project = await prisma.project.create({
    data: {
      organizationId: orgId,
      name: data.name,
      code: data.code,
      address: data.address,
      status: data.status,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      description: data.description || null,
    },
  });

  await logAudit({
    projectId: project.id,
    userId: session.user.id,
    toolKey: "directory",
    action: "CREATE",
    entityType: "Project",
    entityId: project.id,
    details: `تم إنشاء مشروع جديد "${project.name}" بكود ${project.code}`,
  });

  return NextResponse.json(project, { status: 201 });
}
