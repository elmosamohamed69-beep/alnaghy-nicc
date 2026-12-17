import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { RfisManager } from "@/components/RfisManager";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function RfisPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = (session.permissions.rfis ?? "NONE") as PermissionLevel;
  if (!hasPermission(session.permissions, "rfis", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="طلبات الاستفسار (RFIs)"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [rfis, drawings, users] = await Promise.all([
    prisma.rFI.findMany({
      where: { projectId: session.project.id },
      include: {
        drawing: { select: { id: true, number: true, title: true } },
        createdBy: { select: { id: true, name: true, roleTitle: true } },
        ballInCourt: { select: { id: true, name: true, roleTitle: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: { name: true, roleTitle: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.drawing.findMany({
      where: { projectId: session.project.id },
      select: { id: true, number: true, title: true },
      orderBy: { number: "asc" },
    }),
    prisma.user.findMany({
      where: { company: { projectId: session.project.id } },
      select: { id: true, name: true, roleTitle: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const serializedRfis = rfis.map((r) => ({
    id: r.id,
    number: r.number,
    title: r.title,
    question: r.question,
    officialAnswer: r.officialAnswer,
    priority: r.priority,
    status: r.status,
    dueDate: r.dueDate.toISOString(),
    drawing: r.drawing,
    markupRef: r.markupRef,
    attachmentName: r.attachmentName,
    attachmentUrl: r.attachmentUrl,
    costImpact: r.costImpact,
    scheduleImpact: r.scheduleImpact,
    convertedToChangeEvent: r.convertedToChangeEvent,
    createdBy: r.createdBy,
    ballInCourt: r.ballInCourt,
    createdAt: r.createdAt.toISOString(),
    messages: r.messages.map((m) => ({
      id: m.id,
      eventType: m.eventType,
      body: m.body,
      authorName: m.author?.name ?? "النظام",
      createdAt: m.createdAt.toISOString(),
    })),
  }));

  return (
    <RfisManager
      initialRfis={serializedRfis}
      drawings={drawings}
      users={users}
      canAct={hasPermission(session.permissions, "rfis", "STANDARD")}
      currentLevel={currentLevel}
    />
  );
}
