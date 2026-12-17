import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { PrimeContractClient } from "@/components/PrimeContractClient";

export const dynamic = "force-dynamic";

export default async function PrimeContractPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "prime_contract", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="العقد الرئيسي (Prime Contract)"
        currentLevel={session.permissions.prime_contract ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [lines, project] = await Promise.all([
    prisma.primeContractLine.findMany({
      where: { projectId: session.project.id },
      orderBy: { itemCode: "asc" },
    }),
    prisma.project.findUnique({
      where: { id: session.project.id },
      select: { contractFileName: true, contractFileUrl: true },
    }),
  ]);

  return (
    <PrimeContractClient
      lines={lines}
      contractFileName={project?.contractFileName ?? null}
      contractFileUrl={project?.contractFileUrl ?? null}
      canEdit={hasPermission(session.permissions, "prime_contract", "STANDARD")}
      canDelete={hasPermission(session.permissions, "prime_contract", "ADMIN")}
    />
  );
}
