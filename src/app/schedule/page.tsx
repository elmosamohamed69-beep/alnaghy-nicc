import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { ScheduleClient } from "@/components/ScheduleClient";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "schedule", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الجدول الزمني (Schedule)"
        currentLevel={session.permissions.schedule ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const tasks = await prisma.scheduleTask.findMany({
    where: { projectId: session.project.id },
    orderBy: { wbs: "asc" },
  });

  return (
    <ScheduleClient
      tasks={tasks.map((t) => ({
        ...t,
        startDate: t.startDate.toISOString(),
        endDate: t.endDate.toISOString(),
      }))}
      canEdit={hasPermission(session.permissions, "schedule", "STANDARD")}
      canDelete={hasPermission(session.permissions, "schedule", "ADMIN")}
    />
  );
}
