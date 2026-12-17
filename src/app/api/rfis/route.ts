import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createRfiSchema = z.object({
  title: z.string().min(3, "عنوان الاستفسار مطلوب"),
  question: z.string().min(5, "نص السؤال مطلوب"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  dueDate: z.string().min(1, "تاريخ الرد المطلوب إلزامي"),
  drawingId: z.string().optional().nullable(),
  markupRef: z.string().optional().nullable(),
  attachmentName: z.string().optional().nullable(),
  attachmentUrl: z.string().optional().nullable(),
  ballInCourtId: z.string().optional().nullable(),
  costImpact: z.boolean().default(false),
  scheduleImpact: z.boolean().default(false),
  submitToReview: z.boolean().default(false),
});

export async function GET() {
  const gate = await requireToolPermission("rfis", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const rfis = await prisma.rFI.findMany({
    where: { projectId: gate.session.project.id },
    include: {
      drawing: { select: { id: true, number: true, title: true } },
      createdBy: { select: { name: true, roleTitle: true } },
      ballInCourt: { select: { id: true, name: true, roleTitle: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(rfis);
}

export async function POST(req: Request) {
  const gate = await requireToolPermission("rfis", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createRfiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const projectId = gate.session.project.id;

  // Auto-generate next RFI number (e.g. RFI-048)
  const existing = await prisma.rFI.findMany({
    where: { projectId },
    select: { number: true },
  });
  let maxNum = 44;
  for (const row of existing) {
    const m = row.number.match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  const number = `RFI-${String(maxNum + 1).padStart(3, "0")}`;

  const status = parsed.data.submitToReview ? "INTERNAL_REVIEW" : "DRAFT";

  const rfi = await prisma.rFI.create({
    data: {
      projectId,
      number,
      title: parsed.data.title.trim(),
      question: parsed.data.question.trim(),
      priority: parsed.data.priority,
      status,
      dueDate: new Date(parsed.data.dueDate),
      drawingId: parsed.data.drawingId || null,
      markupRef: parsed.data.markupRef?.trim() || null,
      attachmentName: parsed.data.attachmentName || null,
      attachmentUrl: parsed.data.attachmentUrl || null,
      costImpact: parsed.data.costImpact,
      scheduleImpact: parsed.data.scheduleImpact,
      createdById: gate.session.user.id,
      ballInCourtId: parsed.data.ballInCourtId || gate.session.user.id,
    },
  });

  await prisma.rFIMessage.create({
    data: {
      rfiId: rfi.id,
      authorId: gate.session.user.id,
      eventType: status === "INTERNAL_REVIEW" ? "SUBMIT_REVIEW" : "NOTE",
      body:
        status === "INTERNAL_REVIEW"
          ? `تم إنشاء ${number} وإرساله لمراجعة مدير المشروع.`
          : `تم إنشاء ${number} كمسودة (Draft).`,
    },
  });

  await logAudit({
    projectId,
    userId: gate.session.user.id,
    toolKey: "rfis",
    action: "CREATE",
    entityType: "RFI",
    entityId: rfi.id,
    details: `إنشاء ${number}: "${rfi.title}" (${status})`,
  });

  return NextResponse.json(rfi, { status: 201 });
}
