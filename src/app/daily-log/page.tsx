import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { DailyLogClient } from "@/components/DailyLogClient";

export const dynamic = "force-dynamic";

export default async function DailyLogPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "daily_log", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="التقرير اليومي (Daily Log)"
        currentLevel={session.permissions.daily_log ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const logs = await prisma.dailyLog.findMany({
    where: { projectId: session.project.id },
    orderBy: { logDate: "desc" },
  });

  return (
    <DailyLogClient
      logs={logs.map((l) => ({
        ...l,
        logDate: l.logDate.toISOString(),
      }))}
      canEdit={hasPermission(session.permissions, "daily_log", "STANDARD")}
    />
  );
}
