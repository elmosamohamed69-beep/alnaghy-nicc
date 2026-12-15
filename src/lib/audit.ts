import { prisma } from "./prisma";

export async function logAudit({
  projectId,
  userId,
  toolKey,
  action,
  entityType,
  entityId,
  details,
}: {
  projectId: string;
  userId?: string | null;
  toolKey: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "PERMISSION_CHANGE";
  entityType: string;
  entityId?: string | null;
  details: string;
}) {
  return prisma.auditLog.create({
    data: {
      projectId,
      userId: userId ?? null,
      toolKey,
      action,
      entityType,
      entityId: entityId ?? null,
      details,
    },
  });
}
