import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { ProjectsManager } from "@/components/ProjectsManager";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const session = await getSessionContext();
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { companies: true, auditLogs: true } },
    },
  });

  const serialized = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
    address: p.address,
    status: p.status,
    startDate: p.startDate.toISOString(),
    endDate: p.endDate.toISOString(),
    description: p.description,
    companyCount: p._count.companies,
    auditCount: p._count.auditLogs,
  }));

  return (
    <ProjectsManager
      initialProjects={serialized}
      activeProjectId={session?.project.id ?? null}
      isSystemAdmin={session?.user.isSystemAdmin ?? false}
    />
  );
}
