import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createMarkupSchema = z.object({
  revisionId: z.string().min(1),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  width: z.number().min(4).max(50).default(14),
  height: z.number().min(4).max(50).default(10),
  type: z.enum(["CLOUD", "PIN", "NOTE"]).default("CLOUD"),
  note: z.string().min(2, "اكتب الملاحظة أولًا"),
  linkedType: z.enum(["RFI", "PHOTO", "PUNCH_ITEM"]).optional().nullable(),
  linkedRef: z.string().optional().nullable(),
  color: z.string().default("#ef4444"),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("drawings", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createMarkupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const rev = await prisma.drawingRevision.findUnique({
    where: { id: parsed.data.revisionId },
    include: { drawing: true },
  });
  if (!rev || rev.drawing.projectId !== gate.session.project.id) {
    return NextResponse.json({ error: "الإصدار غير موجود" }, { status: 404 });
  }

  const markup = await prisma.drawingMarkup.create({
    data: {
      revisionId: rev.id,
      x: parsed.data.x,
      y: parsed.data.y,
      width: parsed.data.width,
      height: parsed.data.height,
      type: parsed.data.type,
      note: parsed.data.note.trim(),
      linkedType: parsed.data.linkedType || null,
      linkedRef: parsed.data.linkedRef?.trim() || null,
      color: parsed.data.color,
      createdById: gate.session.user.id,
    },
    include: {
      createdBy: { select: { name: true, roleTitle: true } },
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "drawings",
    action: "CREATE",
    entityType: "DrawingMarkup",
    entityId: markup.id,
    details: `إضافة ${markup.type} على اللوحة ${rev.drawing.number} (${rev.revisionNo}): "${markup.note}"${markup.linkedRef ? ` — مرتبط بـ ${markup.linkedRef}` : ""}`,
  });

  return NextResponse.json(markup, { status: 201 });
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("drawings", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "معرّف الملاحظة مطلوب" }, { status: 400 });
  }

  const existing = await prisma.drawingMarkup.findUnique({
    where: { id },
    include: { revision: { include: { drawing: true } } },
  });
  if (!existing || existing.revision.drawing.projectId !== gate.session.project.id) {
    return NextResponse.json({ error: "الملاحظة غير موجودة" }, { status: 404 });
  }

  await prisma.drawingMarkup.delete({ where: { id } });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "drawings",
    action: "DELETE",
    entityType: "DrawingMarkup",
    entityId: id,
    details: `تم حذف تعليق Markup من اللوحة ${existing.revision.drawing.number}`,
  });

  return NextResponse.json({ ok: true });
}
