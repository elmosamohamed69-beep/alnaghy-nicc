import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { TOOLS } from "@/lib/tools";

const createEmployeeSchema = z.object({
  companyId: z.string().min(1, "الشركة مطلوبة"),
  name: z.string().min(2, "اسم الموظف مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صالح"),
  roleTitle: z.string().min(2, "المسمى الوظيفي مطلوب"),
  phone: z.string().optional(),
  password: z.string().min(6, "كلمة المرور 6 أحرف على الأقل"),
  permissions: z
    .record(z.enum(["NONE", "READ_ONLY", "STANDARD", "ADMIN"]))
    .optional(),
});

const patchEmployeeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).optional(),
  roleTitle: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(6, "كلمة المرور 6 أحرف على الأقل").optional(),
  permissions: z
    .record(z.enum(["NONE", "READ_ONLY", "STANDARD", "ADMIN"]))
    .optional(),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("employees", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json(
      { error: "البريد الإلكتروني مستخدم بالفعل" },
      { status: 409 }
    );
  }

  const employee = await prisma.user.create({
    data: {
      companyId: parsed.data.companyId,
      name: parsed.data.name.trim(),
      email,
      passwordHash: hashPassword(parsed.data.password),
      roleTitle: parsed.data.roleTitle.trim(),
      phone: parsed.data.phone?.trim() || null,
      isActive: true,
    },
    include: { company: true },
  });

  const permOverrides = parsed.data.permissions ?? {};
  await prisma.toolPermission.createMany({
    data: TOOLS.map((t) => ({
      projectId: gate.session.project.id,
      userId: employee.id,
      toolKey: t.key,
      level: permOverrides[t.key] ?? "NONE",
    })),
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "employees",
    action: "CREATE",
    entityType: "Employee",
    entityId: employee.id,
    details: `إضافة الموظف "${employee.name}" (${employee.roleTitle}) وتعيين كلمة المرور وصلاحيات الوصول.`,
  });

  return NextResponse.json(employee, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("employees", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target) {
    return NextResponse.json({ error: "الموظف غير موجود" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.roleTitle ? { roleTitle: parsed.data.roleTitle.trim() } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
        ...(parsed.data.isActive !== undefined && !target.isSystemAdmin
          ? { isActive: parsed.data.isActive }
          : {}),
        ...(parsed.data.password
          ? { passwordHash: hashPassword(parsed.data.password) }
          : {}),
      },
    });

    if (parsed.data.permissions && !target.isSystemAdmin) {
      for (const [toolKey, level] of Object.entries(parsed.data.permissions)) {
        await tx.toolPermission.upsert({
          where: {
            projectId_userId_toolKey: {
              projectId: gate.session.project.id,
              userId: target.id,
              toolKey,
            },
          },
          update: { level },
          create: {
            projectId: gate.session.project.id,
            userId: target.id,
            toolKey,
            level,
          },
        });
      }
    }
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "employees",
    action: parsed.data.permissions ? "PERMISSION_CHANGE" : "UPDATE",
    entityType: "Employee",
    entityId: target.id,
    details: parsed.data.password
      ? `تغيير كلمة مرور الموظف "${target.name}"`
      : parsed.data.permissions
      ? `تحديث صلاحيات الوصول للموظف "${target.name}"`
      : `تحديث بيانات الموظف "${target.name}"`,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("employees", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "غير موجود" }, { status: 404 });
  if (target.isSystemAdmin) {
    return NextResponse.json(
      { error: "لا يمكن حذف حساب مدير النظام." },
      { status: 400 }
    );
  }

  await prisma.user.delete({ where: { id } });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "employees",
    action: "DELETE",
    entityType: "Employee",
    entityId: id,
    details: `حذف حساب الموظف "${target.name}"`,
  });

  return NextResponse.json({ ok: true });
}
