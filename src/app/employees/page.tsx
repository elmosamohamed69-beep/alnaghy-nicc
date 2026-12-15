import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { EmployeesClient } from "@/components/EmployeesClient";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = (session.permissions.employees ??
    session.permissions.directory ??
    "NONE") as PermissionLevel;

  if (
    !hasPermission(session.permissions, "employees", "READ_ONLY") &&
    !hasPermission(session.permissions, "directory", "READ_ONLY")
  ) {
    return (
      <AccessDenied
        toolLabel="الموظفون والصلاحيات"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [companies, users] = await Promise.all([
    prisma.company.findMany({
      where: { projectId: session.project.id },
      select: { id: true, name: true, type: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      where: { company: { projectId: session.project.id } },
      include: {
        company: { select: { id: true, name: true, type: true } },
        permissions: { where: { projectId: session.project.id } },
        auditLogs: {
          where: { projectId: session.project.id },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: {
            auditLogs: true,
            rfisCreated: true,
            rfisBallInCourt: true,
            submittalsBuilt: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const serialized = users.map((u) => {
    const perms: Record<string, PermissionLevel> = {};
    for (const p of u.permissions) {
      perms[p.toolKey] = p.level as PermissionLevel;
    }
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      roleTitle: u.roleTitle,
      phone: u.phone,
      isSystemAdmin: u.isSystemAdmin,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      company: u.company,
      permissions: perms,
      analytics: {
        auditActions: u._count.auditLogs,
        rfisCreated: u._count.rfisCreated,
        rfisPending: u._count.rfisBallInCourt,
        submittalsCreated: u._count.submittalsBuilt,
        lastActivityAt: u.auditLogs[0]?.createdAt.toISOString() ?? null,
        lastActivityText: u.auditLogs[0]?.details ?? null,
      },
    };
  });

  return (
    <EmployeesClient
      employees={serialized}
      companies={companies}
      canManage={
        hasPermission(session.permissions, "employees", "ADMIN") ||
        hasPermission(session.permissions, "directory", "ADMIN")
      }
    />
  );
}
