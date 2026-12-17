import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { DrawingsLog } from "@/components/DrawingsLog";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function DrawingsPage() {
  const session = await getSessionContext();
  if (!session) return null;

  const currentLevel = (session.permissions.drawings ?? "NONE") as PermissionLevel;
  if (!hasPermission(session.permissions, "drawings", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="المخططات (Drawings)"
        currentLevel={currentLevel}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const drawings = await prisma.drawing.findMany({
    where: { projectId: session.project.id },
    include: {
      revisions: {
        orderBy: { revisionIndex: "desc" },
        include: {
          uploadedBy: { select: { name: true } },
          _count: { select: { markups: true, downloads: true } },
        },
      },
    },
    orderBy: { number: "asc" },
  });

  const serialized = drawings.map((d) => ({
    id: d.id,
    number: d.number,
    title: d.title,
    discipline: d.discipline,
    revisions: d.revisions.map((r) => ({
      id: r.id,
      revisionNo: r.revisionNo,
      revisionIndex: r.revisionIndex,
      isCurrent: r.isCurrent,
      status: r.status,
      fileName: r.fileName,
      fileUrl: r.fileUrl,
      dwgFileName: r.dwgFileName,
      dwgFileUrl: r.dwgFileUrl,
      fileSize: r.fileSize,
      notes: r.notes,
      issuedDate: r.issuedDate.toISOString(),
      uploadedByName: r.uploadedBy?.name ?? "النظام",
      markupCount: r._count.markups,
      downloadCount: r._count.downloads,
    })),
  }));

  return (
    <DrawingsLog
      projectName={session.project.name}
      initialDrawings={serialized}
      canUpload={hasPermission(session.permissions, "drawings", "ADMIN")}
      currentLevel={currentLevel}
    />
  );
}
