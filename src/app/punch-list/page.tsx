import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { PunchListClient } from "@/components/PunchListClient";

export const dynamic = "force-dynamic";

export default async function PunchListPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "punch_list", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الملاحظات والعيوب (Punch List)"
        currentLevel={session.permissions.punch_list ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const items = await prisma.punchItem.findMany({
    where: { projectId: session.project.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PunchListClient
      items={items.map((p) => ({
        ...p,
        dueDate: p.dueDate.toISOString(),
      }))}
      canEdit={hasPermission(session.permissions, "punch_list", "STANDARD")}
    />
  );
}
