import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const PLAN_DEFAULTS: Record<
  "TRIAL" | "PRO" | "ENTERPRISE",
  { maxProjects: number; maxUsers: number; maxStorageMb: number }
> = {
  TRIAL: { maxProjects: 1, maxUsers: 10, maxStorageMb: 256 },
  PRO: { maxProjects: 5, maxUsers: 35, maxStorageMb: 2048 },
  ENTERPRISE: { maxProjects: 50, maxUsers: 250, maxStorageMb: 10240 },
};

async function ensureDefaultOrg() {
  const count = await prisma.organization.count();
  if (count === 0) {
    const org = await prisma.organization.create({
      data: {
        name: "ALNAGHY - NICC",
        slug: "alnaghy-nicc",
        plan: "ENTERPRISE",
        status: "ACTIVE",
        maxProjects: 50,
        maxUsers: 250,
        maxStorageMb: 10240,
        notes: "المؤسسة الرئيسية للمنصة",
      },
    });
    await prisma.project.updateMany({
      where: { organizationId: null },
      data: { organizationId: org.id },
    });
  }
}

export async function GET() {
  const session = await getSessionContext();
  if (!session?.user.isSystemAdmin) {
    return NextResponse.json(
      { error: "إدارة الاشتراكات متاحة لمدير النظام فقط" },
      { status: 403 }
    );
  }

  await ensureDefaultOrg();

  const orgs = await prisma.organization.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      projects: {
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
        },
      },
    },
  });

  const enriched = await Promise.all(
    orgs.map(async (org) => {
      const projectIds = org.projects.map((p) => p.id);
      const [userCount, storageAgg] = await Promise.all([
        projectIds.length > 0
          ? prisma.user.count({
              where: { company: { projectId: { in: projectIds } } },
            })
          : Promise.resolve(0),
        projectIds.length > 0
          ? prisma.storedFile.aggregate({
              where: { projectId: { in: projectIds } },
              _sum: { size: true },
            })
          : Promise.resolve({ _sum: { size: 0 } }),
      ]);

      return {
        ...org,
        userCount,
        storageBytes: storageAgg._sum.size ?? 0,
      };
    })
  );

  const unassignedProjects = await prisma.project.findMany({
    where: { organizationId: null },
    select: { id: true, name: true, code: true },
  });

  return NextResponse.json({
    organizations: enriched,
    unassignedProjects,
  });
}

const createOrgSchema = z.object({
  name: z.string().min(2, "اسم المؤسسة مطلوب"),
  slug: z
    .string()
    .min(2, "المعرف مطلوب")
    .regex(/^[a-z0-9-]+$/, "المعرف يجب أن يحتوي على أحرف إنجليزية صغيرة وأرقام وشرطة فقط"),
  plan: z.enum(["TRIAL", "PRO", "ENTERPRISE"]).default("PRO"),
  status: z.enum(["ACTIVE", "SUSPENDED", "EXPIRED"]).default("ACTIVE"),
  maxProjects: z.number().int().min(1).optional(),
  maxUsers: z.number().int().min(1).optional(),
  maxStorageMb: z.number().int().min(50).optional(),
  expiresAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const session = await getSessionContext();
  if (!session?.user.isSystemAdmin) {
    return NextResponse.json(
      { error: "إدارة الاشتراكات متاحة لمدير النظام فقط" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createOrgSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existing = await prisma.organization.findUnique({
    where: { slug: data.slug },
  });
  if (existing) {
    return NextResponse.json(
      { error: "المعرّف (Slug) مستخدم لمؤسسة أخرى" },
      { status: 409 }
    );
  }

  const defaults = PLAN_DEFAULTS[data.plan];
  const org = await prisma.organization.create({
    data: {
      name: data.name,
      slug: data.slug,
      plan: data.plan,
      status: data.status,
      maxProjects: data.maxProjects ?? defaults.maxProjects,
      maxUsers: data.maxUsers ?? defaults.maxUsers,
      maxStorageMb: data.maxStorageMb ?? defaults.maxStorageMb,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      notes: data.notes || null,
    },
  });

  await logAudit({
    projectId: session.project.id,
    userId: session.user.id,
    toolKey: "directory",
    action: "CREATE",
    entityType: "Organization",
    entityId: org.id,
    details: `إنشاء اشتراك مؤسسة جديدة "${org.name}" بباقة ${org.plan}`,
  });

  return NextResponse.json(org, { status: 201 });
}

const patchOrgSchema = z.object({
  id: z.string().min(1),
  plan: z.enum(["TRIAL", "PRO", "ENTERPRISE"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "EXPIRED"]).optional(),
  maxProjects: z.number().int().min(1).optional(),
  maxUsers: z.number().int().min(1).optional(),
  maxStorageMb: z.number().int().min(50).optional(),
  expiresAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  assignProjectId: z.string().optional(),
});

export async function PATCH(req: Request) {
  const session = await getSessionContext();
  if (!session?.user.isSystemAdmin) {
    return NextResponse.json(
      { error: "إدارة الاشتراكات متاحة لمدير النظام فقط" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = patchOrgSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const { id, assignProjectId, ...rest } = parsed.data;
  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) {
    return NextResponse.json({ error: "المؤسسة غير موجودة" }, { status: 404 });
  }

  if (assignProjectId) {
    await prisma.project.update({
      where: { id: assignProjectId },
      data: { organizationId: id },
    });
  }

  const updated = await prisma.organization.update({
    where: { id },
    data: {
      ...(rest.plan ? { plan: rest.plan } : {}),
      ...(rest.status ? { status: rest.status } : {}),
      ...(rest.maxProjects !== undefined ? { maxProjects: rest.maxProjects } : {}),
      ...(rest.maxUsers !== undefined ? { maxUsers: rest.maxUsers } : {}),
      ...(rest.maxStorageMb !== undefined ? { maxStorageMb: rest.maxStorageMb } : {}),
      ...(rest.expiresAt !== undefined
        ? { expiresAt: rest.expiresAt ? new Date(rest.expiresAt) : null }
        : {}),
      ...(rest.notes !== undefined ? { notes: rest.notes } : {}),
    },
  });

  await logAudit({
    projectId: session.project.id,
    userId: session.user.id,
    toolKey: "directory",
    action: "UPDATE",
    entityType: "Organization",
    entityId: updated.id,
    details: `تحديث اشتراك "${updated.name}" (${updated.plan} / ${updated.status})`,
  });

  return NextResponse.json(updated);
}
