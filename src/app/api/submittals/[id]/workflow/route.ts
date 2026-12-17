import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const workflowActionSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("DECIDE"),
    stepId: z.string().min(1),
    decision: z.enum([
      "APPROVED",
      "APPROVED_AS_NOTED",
      "REVISE_AND_RESUBMIT",
      "REJECTED",
    ]),
    comment: z.string().optional(),
  }),
  z.object({
    mode: z.literal("RESUBMIT"),
    fileName: z.string().min(2, "اسم ملف الإصدار الجديد مطلوب"),
    fileUrl: z.string().optional().nullable(),
    notes: z.string().optional(),
  }),
  z.object({
    mode: z.literal("STAGE"),
    currentStageLabel: z.string().min(2),
  }),
]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireToolPermission("submittals", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const sub = await prisma.submittal.findFirst({
    where: { id, projectId: gate.session.project.id },
    include: {
      revisions: { orderBy: { revIndex: "desc" } },
      workflowSteps: { orderBy: { stepOrder: "asc" } },
    },
  });
  if (!sub) {
    return NextResponse.json({ error: "الاعتماد غير موجود" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = workflowActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  if (parsed.data.mode === "STAGE") {
    await prisma.submittal.update({
      where: { id: sub.id },
      data: { currentStageLabel: parsed.data.currentStageLabel },
    });
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.mode === "DECIDE") {
    const { stepId, decision, comment } = parsed.data;
    const step = sub.workflowSteps.find((s) => s.id === stepId);
    if (!step) {
      return NextResponse.json({ error: "خطوة المراجعة غير موجودة" }, { status: 404 });
    }

    await prisma.submittalWorkflowStep.update({
      where: { id: stepId },
      data: {
        status: decision,
        comment: comment?.trim() || null,
        decidedAt: new Date(),
      },
    });

    const latestRev = sub.revisions[0];
    let nextSubStatus = sub.status;
    let nextBallId: string | null = sub.ballInCourtId;

    if (decision === "REVISE_AND_RESUBMIT" || decision === "REJECTED") {
      nextSubStatus = decision;
      nextBallId = sub.createdById;
      if (latestRev) {
        await prisma.submittalRevision.update({
          where: { id: latestRev.id },
          data: { outcome: decision },
        });
      }
    } else {
      // Check if there is a next pending step in the sequential chain
      const nextStep = sub.workflowSteps.find(
        (s) => s.stepOrder > step.stepOrder && s.status === "PENDING"
      );
      if (nextStep) {
        nextSubStatus = "SUBMITTED";
        nextBallId = nextStep.reviewerId;
      } else {
        // Final approval achieved!
        nextSubStatus = "CLOSED";
        nextBallId = null;
        if (latestRev) {
          await prisma.submittalRevision.update({
            where: { id: latestRev.id },
            data: { outcome: decision },
          });
        }
      }
    }

    await prisma.submittal.update({
      where: { id: sub.id },
      data: { status: nextSubStatus, ballInCourtId: nextBallId },
    });

    await logAudit({
      projectId: gate.session.project.id,
      userId: gate.session.user.id,
      toolKey: "submittals",
      action: "UPDATE",
      entityType: "Submittal",
      entityId: sub.id,
      details: `${sub.number} (${step.roleLabel}): قرار "${decision}"${comment ? ` — ${comment}` : ""}`,
    });

    return NextResponse.json({ ok: true, status: nextSubStatus });
  }

  // RESUBMIT: create next revision (Rev 1 -> Rev 2) and reset workflow steps!
  const nextRevIndex = (sub.revisions[0]?.revIndex ?? 0) + 1;
  const nextRevNo = `Rev ${nextRevIndex}`;

  await prisma.submittalRevision.create({
    data: {
      submittalId: sub.id,
      revisionNo: nextRevNo,
      revIndex: nextRevIndex,
      fileName: parsed.data.fileName.trim(),
      fileUrl: parsed.data.fileUrl || null,
      notes: parsed.data.notes?.trim() || "إعادة تقديم بعد تنفيذ الملاحظات.",
      outcome: "PENDING",
    },
  });

  await prisma.submittalWorkflowStep.updateMany({
    where: { submittalId: sub.id },
    data: { status: "PENDING", comment: null, decidedAt: null },
  });

  await prisma.submittal.update({
    where: { id: sub.id },
    data: {
      currentRevisionNo: nextRevNo,
      status: "SUBMITTED",
      ballInCourtId: sub.workflowSteps[0]?.reviewerId ?? null,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "submittals",
    action: "CREATE",
    entityType: "SubmittalRevision",
    entityId: sub.id,
    details: `إعادة تقديم ${sub.number} بإصدار جديد ${nextRevNo} وتكرار سلسلة الموافقات.`,
  });

  return NextResponse.json({ ok: true, revisionNo: nextRevNo });
}
