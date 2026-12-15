import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { InspectionsClient } from "@/components/InspectionsClient";

export const dynamic = "force-dynamic";

export default async function InspectionsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "inspections", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الفحوصات (Inspections)"
        currentLevel={session.permissions.inspections ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const inspections = await prisma.inspection.findMany({
    where: { projectId: session.project.id },
    include: { items: true },
    orderBy: { inspectedAt: "desc" },
  });

  return (
    <InspectionsClient
      inspections={inspections.map((i) => ({
        ...i,
        inspectedAt: i.inspectedAt.toISOString(),
      }))}
      canEdit={hasPermission(session.permissions, "inspections", "STANDARD")}
    />
  );
}
