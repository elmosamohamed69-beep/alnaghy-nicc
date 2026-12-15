import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { ChangeEventsClient } from "@/components/ChangeEventsClient";

export const dynamic = "force-dynamic";

export default async function ChangeEventsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "change_events", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="أحداث وأوامر التغيير (Change Events)"
        currentLevel={session.permissions.change_events ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const events = await prisma.changeEvent.findMany({
    where: { projectId: session.project.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ChangeEventsClient
      events={events}
      canEdit={hasPermission(session.permissions, "change_events", "STANDARD")}
    />
  );
}
