import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { SpecificationsClient } from "@/components/SpecificationsClient";

export const dynamic = "force-dynamic";

export default async function SpecificationsPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "specifications", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المواصفات (Specifications)"
        currentLevel={session.permissions.specifications ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [specs, submittals] = await Promise.all([
    prisma.specSection.findMany({
      where: { projectId: session.project.id },
      orderBy: { code: "asc" },
    }),
    prisma.submittal.findMany({
      where: { projectId: session.project.id },
      select: { specSection: true, number: true },
    }),
  ]);

  return (
    <SpecificationsClient
      specs={specs.map((sp) => ({
        ...sp,
        linkedSubmittals: submittals
          .filter((s) => s.specSection === sp.code)
          .map((s) => s.number),
      }))}
      canEdit={hasPermission(session.permissions, "specifications", "STANDARD")}
      canDelete={hasPermission(session.permissions, "specifications", "ADMIN")}
    />
  );
}
