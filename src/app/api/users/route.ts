import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";
import { TOOLS } from "@/lib/tools";

const createUserSchema = z.object({
  companyId: z.string().min(1, "الشركة مطلوبة"),
  name: z.string().min(2, "اسم المستخدم مطلوب"),
  email: z.string().email("بريد إلكتروني غير صالح"),
  roleTitle: z.string().min(2, "المسمى الوظيفي مطلوب"),
  phone: z.string().optional(),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل").optional(),
});

export async function GET() {
  const gate = await requireToolPermission("directory", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const users = await prisma.user.findMany({
    where: {
      company: { projectId: gate.session.project.id },
    },
    include: {
      company: true,
      permissions: {
        where: { projectId: gate.session.project.id },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const gate = await requireToolPermission("directory", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const company = await prisma.company.findFirst({
    where: {
      id: parsed.data.companyId,
      projectId: gate.session.project.id,
    },
  });
  if (!company) {
    return NextResponse.json({ error: "الشركة غير موجودة في هذا المشروع" }, { status: 404 });
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    return NextResponse.json({ error: "البريد الإلكتروني مستخدم بالفعل" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      companyId: company.id,
      name: parsed.data.name,
      email: parsed.data.email.trim().toLowerCase(),
      passwordHash: hashPassword(parsed.data.password || "123456"),
      roleTitle: parsed.data.roleTitle,
      phone: parsed.data.phone || null,
    },
    include: {
      company: true,
    },
  });

  // Initialize default NONE permissions across all tools (principle of least privilege!)
  await prisma.toolPermission.createMany({
    data: TOOLS.map((tool) => ({
      projectId: gate.session.project.id,
      userId: user.id,
      toolKey: tool.key,
      level: "NONE",
    })),
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "directory",
    action: "CREATE",
    entityType: "User",
    entityId: user.id,
    details: `تمت إضافة المستخدم "${user.name}" (${user.roleTitle}) في شركة "${company.name}" بصلاحيات مبدئية None`,
  });

  return NextResponse.json(user, { status: 201 });
}

const patchUserSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  roleTitle: z.string().min(2).optional(),
  password: z.string().min(6).optional(),
});

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("directory", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target) {
    return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(parsed.data.roleTitle !== undefined ? { roleTitle: parsed.data.roleTitle } : {}),
      ...(parsed.data.password ? { passwordHash: hashPassword(parsed.data.password) } : {}),
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "directory",
    action: "UPDATE",
    entityType: "User",
    entityId: updated.id,
    details: `تحديث بيانات/حالة الموظف "${updated.name}" (${updated.isActive ? "نشط" : "موقوف"})`,
  });

  return NextResponse.json({
    id: updated.id,
    isActive: updated.isActive,
    roleTitle: updated.roleTitle,
  });
}
