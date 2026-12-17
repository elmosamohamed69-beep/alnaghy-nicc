import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { DrawingViewer } from "@/components/DrawingViewer";
import { PermissionLevel } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function DrawingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  const { id } = await params;
  const drawing = await prisma.drawing.findFirst({
    where: {
      id,
      projectId: session.project.id,
    },
    include: {
      revisions: {
        orderBy: { revisionIndex: "desc" },
        include: {
          uploadedBy: { select: { name: true, roleTitle: true } },
          markups: {
            orderBy: { createdAt: "desc" },
            include: {
              createdBy: { select: { name: true, roleTitle: true } },
            },
          },
          downloads: {
            orderBy: { downloadedAt: "desc" },
            take: 25,
            include: {
              user: { select: { name: true, roleTitle: true } },
            },
          },
        },
      },
    },
  });

  if (!drawing) notFound();

  const serialized = {
    id: drawing.id,
    number: drawing.number,
    title: drawing.title,
    discipline: drawing.discipline,
    projectName: session.project.name,
    projectCode: session.project.code,
    revisions: drawing.revisions.map((r) => ({
      id: r.id,
      revisionNo: r.revisionNo,
      revisionIndex: r.revisionIndex,
      isCurrent: r.isCurrent,
      status: r.status,
      fileName: r.fileName,
      fileUrl: r.fileUrl,
      dwgFileName: r.dwgFileName,
      dwgFileUrl: r.dwgFileUrl,
      notes: r.notes,
      issuedDate: r.issuedDate.toISOString(),
      uploadedByName: r.uploadedBy?.name ?? "النظام",
      markups: r.markups.map((m) => ({
        id: m.id,
        x: m.x,
        y: m.y,
        width: m.width,
        height: m.height,
        type: m.type,
        note: m.note,
        linkedType: m.linkedType,
        linkedRef: m.linkedRef,
        color: m.color,
        createdByName: m.createdBy?.name ?? "مستخدم",
        createdAt: m.createdAt.toISOString(),
      })),
      downloads: r.downloads.map((d) => ({
        id: d.id,
        withMarkups: d.withMarkups,
        downloadedAt: d.downloadedAt.toISOString(),
        userName: d.user?.name ?? "مستخدم",
      })),
    })),
  };

  return (
    <DrawingViewer
      drawing={serialized}
      canMarkup={hasPermission(session.permissions, "drawings", "STANDARD")}
      canDeleteMarkup={hasPermission(session.permissions, "drawings", "ADMIN")}
    />
  );
}
