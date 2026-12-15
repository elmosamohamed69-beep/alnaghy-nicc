import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { PayAppsClient } from "@/components/PayAppsClient";

export const dynamic = "force-dynamic";

export default async function PayApplicationsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "pay_applications", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المستخلصات (Pay Applications)"
        currentLevel={session.permissions.pay_applications ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const apps = await prisma.payApplication.findMany({
    where: { projectId: session.project.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PayAppsClient
      apps={apps}
      canEdit={hasPermission(session.permissions, "pay_applications", "STANDARD")}
    />
  );
}
