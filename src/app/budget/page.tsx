import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { BudgetClient } from "@/components/BudgetClient";

export const dynamic = "force-dynamic";

export default async function BudgetPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "budget", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الميزانية (Budget)"
        currentLevel={session.permissions.budget ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const lines = await prisma.budgetLine.findMany({
    where: { projectId: session.project.id },
    orderBy: { costCode: "asc" },
  });

  return (
    <BudgetClient
      lines={lines}
      canEdit={hasPermission(session.permissions, "budget", "STANDARD")}
      canDelete={hasPermission(session.permissions, "budget", "ADMIN")}
    />
  );
}
