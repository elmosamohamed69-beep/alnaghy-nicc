import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { CommitmentsClient } from "@/components/CommitmentsClient";

export const dynamic = "force-dynamic";

export default async function CommitmentsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "commitments", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="عقود الباطن وأوامر الشراء (Commitments)"
        currentLevel={session.permissions.commitments ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const rows = await prisma.commitment.findMany({
    where: { projectId: session.project.id },
    orderBy: { number: "asc" },
  });

  return (
    <CommitmentsClient
      rows={rows}
      canEdit={hasPermission(session.permissions, "commitments", "STANDARD")}
      canDelete={hasPermission(session.permissions, "commitments", "ADMIN")}
    />
  );
}
