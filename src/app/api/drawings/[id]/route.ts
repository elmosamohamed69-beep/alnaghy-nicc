import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireToolPermission("drawings", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const drawing = await prisma.drawing.findFirst({
    where: {
      id,
      projectId: gate.session.project.id,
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
            take: 30,
            include: {
              user: { select: { name: true, roleTitle: true } },
            },
          },
        },
      },
    },
  });

  if (!drawing) {
    return NextResponse.json({ error: "اللوحة غير موجودة" }, { status: 404 });
  }

  return NextResponse.json(drawing);
}
