import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { DirectoryManager } from "@/components/DirectoryManager";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function DirectoryPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = (session.permissions.directory ?? "NONE") as PermissionLevel;
  if (!hasPermission(session.permissions, "directory", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الدليل والصلاحيات"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [companies, users] = await Promise.all([
    prisma.company.findMany({
      where: { projectId: session.project.id },
      include: { _count: { select: { users: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      where: { company: { projectId: session.project.id } },
      include: {
        company: { select: { id: true, name: true, type: true, specialty: true } },
        permissions: { where: { projectId: session.project.id } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const serializedCompanies = companies.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    specialty: c.specialty,
    email: c.email,
    phone: c.phone,
    userCount: c._count.users,
  }));

  const serializedUsers = users.map((u) => {
    const permMap: Record<string, PermissionLevel> = {};
    for (const p of u.permissions) {
      permMap[p.toolKey] = p.level as PermissionLevel;
    }
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      roleTitle: u.roleTitle,
      phone: u.phone,
      isSystemAdmin: u.isSystemAdmin,
      isActive: u.isActive,
      company: u.company,
      permissions: permMap,
    };
  });

  return (
    <DirectoryManager
      projectName={session.project.name}
      companies={serializedCompanies}
      users={serializedUsers}
      canEdit={hasPermission(session.permissions, "directory", "ADMIN")}
      currentLevel={currentLevel}
    />
  );
}
