import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { SubmittalsManager } from "@/components/SubmittalsManager";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function SubmittalsPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = (session.permissions.submittals ?? "NONE") as PermissionLevel;
  if (!hasPermission(session.permissions, "submittals", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الاعتمادات (Submittals)"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const [submittals, companies, users] = await Promise.all([
    prisma.submittal.findMany({
      where: { projectId: session.project.id },
      include: {
        subcontractor: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, roleTitle: true } },
        ballInCourt: { select: { id: true, name: true, roleTitle: true } },
        revisions: { orderBy: { revIndex: "desc" } },
        workflowSteps: {
          orderBy: { stepOrder: "asc" },
          include: { reviewer: { select: { id: true, name: true, roleTitle: true } } },
        },
      },
      orderBy: { number: "asc" },
    }),
    prisma.company.findMany({
      where: { projectId: session.project.id },
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { company: { projectId: session.project.id } },
      select: { id: true, name: true, roleTitle: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const serialized = submittals.map((s) => ({
    id: s.id,
    number: s.number,
    category: s.category,
    referenceCode: s.referenceCode,
    location: s.location,
    attachmentCount: s.attachmentCount,
    currentStageLabel: s.currentStageLabel,
    specSection: s.specSection,
    title: s.title,
    type: s.type,
    status: s.status,
    currentRevisionNo: s.currentRevisionNo,
    subcontractorName: s.subcontractor?.name ?? "المقاول العام",
    createdByName: s.createdBy?.name ?? "المهندس المسؤول",
    ballInCourtName: s.ballInCourt?.name ?? null,
    requiredOnSiteDate: s.requiredOnSiteDate.toISOString(),
    reviewDays: s.reviewDays,
    fabricationDays: s.fabricationDays,
    revisions: s.revisions.map((r) => ({
      id: r.id,
      revisionNo: r.revisionNo,
      revIndex: r.revIndex,
      fileName: r.fileName,
      fileUrl: r.fileUrl,
      notes: r.notes,
      outcome: r.outcome,
      submittedAt: r.submittedAt.toISOString(),
    })),
    workflowSteps: s.workflowSteps.map((st) => ({
      id: st.id,
      stepOrder: st.stepOrder,
      roleLabel: st.roleLabel,
      reviewerName: st.reviewer?.name ?? "مراجع",
      status: st.status,
      comment: st.comment,
      decidedAt: st.decidedAt ? st.decidedAt.toISOString() : null,
    })),
  }));

  return (
    <SubmittalsManager
      initialSubmittals={serialized}
      companies={companies}
      users={users}
      canAct={hasPermission(session.permissions, "submittals", "STANDARD")}
      currentLevel={currentLevel}
    />
  );
}
