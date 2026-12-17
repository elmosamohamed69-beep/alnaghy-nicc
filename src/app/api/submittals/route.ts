import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSubmittalSchema = z.object({
  category: z.enum(["SUBMITTAL", "IR", "QUALITY_CONTROL"]).default("SUBMITTAL"),
  referenceCode: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  attachmentCount: z.number().int().min(1).default(1),
  currentStageLabel: z.string().default("عند الاستشاري"),
  specSection: z.string().min(2, "قسم المواصفات مطلوب (مثال: 23 64 00)"),
  title: z.string().min(3, "عنوان الاعتماد مطلوب"),
  type: z.enum(["PRODUCT_DATA", "SHOP_DRAWING", "SAMPLE", "CALCULATION"]),
  fileName: z.string().min(2, "اسم المرفق مطلوب"),
  fileUrl: z.string().optional().nullable(),
  notes: z.string().optional(),
  subcontractorId: z.string().optional().nullable(),
  requiredOnSiteDate: z.string().min(1, "تاريخ التوريد للموقع مطلوب"),
  reviewDays: z.number().int().min(1).max(60).default(14),
  fabricationDays: z.number().int().min(0).max(180).default(30),
  reviewerIds: z.array(z.string()).min(1, "حدد مراجعًا واحدًا على الأقل"),
});

export async function GET() {
  const gate = await requireToolPermission("submittals", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const submittals = await prisma.submittal.findMany({
    where: { projectId: gate.session.project.id },
    include: {
      subcontractor: { select: { id: true, name: true } },
      ballInCourt: { select: { id: true, name: true, roleTitle: true } },
      revisions: { orderBy: { revIndex: "desc" } },
      workflowSteps: {
        orderBy: { stepOrder: "asc" },
        include: { reviewer: { select: { id: true, name: true, roleTitle: true } } },
      },
    },
    orderBy: { number: "asc" },
  });

  return NextResponse.json(submittals);
}

export async function POST(req: Request) {
  const gate = await requireToolPermission("submittals", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSubmittalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const projectId = gate.session.project.id;
  const count = await prisma.submittal.count({ where: { projectId } });
  const prefix =
    parsed.data.category === "IR"
      ? "IR"
      : parsed.data.category === "QUALITY_CONTROL"
      ? "QC"
      : "SUB";
  const number = `${prefix}-${String(count + 1).padStart(3, "0")}`;

  const submittal = await prisma.submittal.create({
    data: {
      projectId,
      number,
      category: parsed.data.category,
      referenceCode: parsed.data.referenceCode?.trim() || null,
      location: parsed.data.location?.trim() || null,
      attachmentCount: parsed.data.attachmentCount,
      currentStageLabel: parsed.data.currentStageLabel,
      specSection: parsed.data.specSection.trim(),
      title: parsed.data.title.trim(),
      type: parsed.data.type,
      status: "SUBMITTED",
      currentRevisionNo: "Rev 1",
      subcontractorId: parsed.data.subcontractorId || null,
      createdById: gate.session.user.id,
      ballInCourtId: parsed.data.reviewerIds[0] ?? null,
      requiredOnSiteDate: new Date(parsed.data.requiredOnSiteDate),
      reviewDays: parsed.data.reviewDays,
      fabricationDays: parsed.data.fabricationDays,
    },
  });

  await prisma.submittalRevision.create({
    data: {
      submittalId: submittal.id,
      revisionNo: "Rev 1",
      revIndex: 1,
      fileName: parsed.data.fileName.trim(),
      fileUrl: parsed.data.fileUrl || null,
      notes: parsed.data.notes?.trim() || null,
      outcome: "PENDING",
    },
  });

  const reviewerUsers = await prisma.user.findMany({
    where: { id: { in: parsed.data.reviewerIds } },
    select: { id: true, roleTitle: true },
  });
  const roleMap = new Map(reviewerUsers.map((u) => [u.id, u.roleTitle]));

  await prisma.submittalWorkflowStep.createMany({
    data: parsed.data.reviewerIds.map((rid, idx) => ({
      submittalId: submittal.id,
      stepOrder: idx + 1,
      roleLabel: roleMap.get(rid) ?? `مراجع ${idx + 1}`,
      reviewerId: rid,
      status: "PENDING",
    })),
  });

  await logAudit({
    projectId,
    userId: gate.session.user.id,
    toolKey: "submittals",
    action: "CREATE",
    entityType: "Submittal",
    entityId: submittal.id,
    details: `إنشاء اعتماد ${number} (قسم ${submittal.specSection}): "${submittal.title}"`,
  });

  return NextResponse.json(submittal, { status: 201 });
}
