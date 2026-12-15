import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";

const downloadSchema = z.object({
  revisionId: z.string().min(1),
  withMarkups: z.boolean().default(false),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("drawings", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = downloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const rev = await prisma.drawingRevision.findUnique({
    where: { id: parsed.data.revisionId },
    include: {
      drawing: true,
      markups: true,
    },
  });

  if (!rev || rev.drawing.projectId !== gate.session.project.id) {
    return NextResponse.json({ error: "الإصدار غير موجود" }, { status: 404 });
  }

  const log = await prisma.drawingDownloadLog.create({
    data: {
      revisionId: rev.id,
      userId: gate.session.user.id,
      withMarkups: parsed.data.withMarkups,
    },
    include: {
      user: { select: { name: true, roleTitle: true } },
    },
  });

  return NextResponse.json({
    log,
    fileName: rev.fileName,
    withMarkups: parsed.data.withMarkups,
    markupCount: parsed.data.withMarkups ? rev.markups.length : 0,
  });
}
