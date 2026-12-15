import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const actionSchema = z.object({
  action: z.enum([
    "SUBMIT_REVIEW",
    "SEND_OPEN",
    "RESPONSE",
    "CLOSE",
    "REOPEN",
    "CHANGE_EVENT",
    "NOTE",
  ]),
  message: z.string().optional(),
  ballInCourtId: z.string().optional().nullable(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireToolPermission("rfis", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const rfi = await prisma.rFI.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!rfi) {
    return NextResponse.json({ error: "طلب الاستفسار غير موجود" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "إجراء غير صالح" }, { status: 400 });
  }

  const { action, message, ballInCourtId } = parsed.data;
  const updateData: Record<string, unknown> = {};
  let eventBody = message?.trim() || "";

  switch (action) {
    case "SUBMIT_REVIEW":
      updateData.status = "INTERNAL_REVIEW";
      if (ballInCourtId) updateData.ballInCourtId = ballInCourtId;
      eventBody = eventBody || "تم إرسال الطلب لمراجعة مدير المشروع.";
      break;
    case "SEND_OPEN":
      updateData.status = "OPEN";
      if (ballInCourtId) updateData.ballInCourtId = ballInCourtId;
      eventBody = eventBody || "تم اعتماد الإرسال الرسمي للاستشاري (Open).";
      break;
    case "RESPONSE":
      if (!eventBody) {
        return NextResponse.json({ error: "يجب كتابة نص الرد الرسمي" }, { status: 400 });
      }
      updateData.status = "ANSWERED";
      updateData.officialAnswer = eventBody;
      updateData.answeredAt = new Date();
      if (ballInCourtId) updateData.ballInCourtId = ballInCourtId;
      break;
    case "CLOSE":
      updateData.status = "CLOSED";
      updateData.closedAt = new Date();
      updateData.ballInCourtId = null;
      eventBody = eventBody || "تم اعتماد الرد وإغلاق الطلب (Closed).";
      break;
    case "REOPEN":
      updateData.status = "OPEN";
      updateData.closedAt = null;
      if (ballInCourtId) updateData.ballInCourtId = ballInCourtId;
      eventBody = eventBody || "الرد غير كافٍ — تمت إعادة فتح الطلب.";
      break;
    case "CHANGE_EVENT":
      updateData.convertedToChangeEvent = true;
      updateData.costImpact = true;
      eventBody = eventBody || "تم تحويل أثر الـ RFI إلى حدث تغيير (Change Event) للمتابعة المالية.";
      break;
    case "NOTE":
      if (!eventBody) {
        return NextResponse.json({ error: "اكتب الملاحظة أولًا" }, { status: 400 });
      }
      break;
  }

  const updated = await prisma.rFI.update({
    where: { id: rfi.id },
    data: updateData,
  });

  await prisma.rFIMessage.create({
    data: {
      rfiId: rfi.id,
      authorId: gate.session.user.id,
      eventType: action,
      body: eventBody,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "rfis",
    action: "UPDATE",
    entityType: "RFI",
    entityId: rfi.id,
    details: `${rfi.number}: تنفيذ إجراء "${action}" — ${eventBody}`,
  });

  return NextResponse.json(updated);
}
