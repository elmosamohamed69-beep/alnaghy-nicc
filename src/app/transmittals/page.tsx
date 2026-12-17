import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { TransmittalsClient } from "@/components/TransmittalsClient";

export const dynamic = "force-dynamic";

export default async function TransmittalsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "transmittals", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المراسلات والمنقولات (Transmittals)"
        currentLevel={session.permissions.transmittals ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const rows = await prisma.transmittal.findMany({
    where: { projectId: session.project.id },
    orderBy: { sentAt: "desc" },
  });

  return (
    <TransmittalsClient
      rows={rows.map((r) => ({ ...r, sentAt: r.sentAt.toISOString() }))}
      canEdit={hasPermission(session.permissions, "transmittals", "STANDARD")}
    />
  );
}
