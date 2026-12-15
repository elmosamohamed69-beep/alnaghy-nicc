import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { MeetingsClient } from "@/components/MeetingsClient";

export const dynamic = "force-dynamic";

export default async function MeetingsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "meetings", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الاجتماعات (Meetings)"
        currentLevel={session.permissions.meetings ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const meetings = await prisma.meeting.findMany({
    where: { projectId: session.project.id },
    include: { items: true },
    orderBy: { date: "desc" },
  });

  return (
    <MeetingsClient
      meetings={meetings.map((m) => ({
        ...m,
        date: m.date.toISOString(),
        items: m.items.map((i) => ({ ...i, dueDate: i.dueDate.toISOString() })),
      }))}
      canEdit={hasPermission(session.permissions, "meetings", "STANDARD")}
    />
  );
}
