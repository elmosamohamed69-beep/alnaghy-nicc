import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  title: z.string().min(3),
  source: z.enum(["RFI", "OWNER_REQUEST", "SITE_CONDITION"]),
  sourceRef: z.string().optional(),
  costCode: z.string().min(2),
  estimatedCost: z.number(),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("change_events", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const count = await prisma.changeEvent.count({
    where: { projectId: gate.session.project.id },
  });
  const ce = await prisma.changeEvent.create({
    data: {
      projectId: gate.session.project.id,
      number: `CE-${String(count + 1).padStart(3, "0")}`,
      title: parsed.data.title,
      source: parsed.data.source,
      sourceRef: parsed.data.sourceRef || null,
      costCode: parsed.data.costCode,
      estimatedCost: parsed.data.estimatedCost,
      status: "EVENT",
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "change_events",
    action: "CREATE",
    entityType: "ChangeEvent",
    entityId: ce.id,
    details: `إنشاء حدث تغيير ${ce.number}: "${ce.title}"`,
  });

  return NextResponse.json(ce, { status: 201 });
}

/**
 * Transitions: EVENT -> COR -> APPROVED_CO (automatically adjusts BudgetLine & PrimeContractLine!)
 */
export async function PATCH(req: Request) {
  const gate = await requireToolPermission("change_events", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !["COR", "APPROVED_CO", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const existing = await prisma.changeEvent.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "غير موجود" }, { status: 404 });
  }

  if (existing.status === "APPROVED_CO") {
    return NextResponse.json({ error: "أمر التغيير معتمد بالفعل" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const ce = await tx.changeEvent.update({
      where: { id: existing.id },
      data: {
        status,
        ...(status === "APPROVED_CO" ? { approvedAt: new Date() } : {}),
      },
    });

    if (status === "APPROVED_CO") {
      // Automatically update linked Budget Line!
      await tx.budgetLine.updateMany({
        where: { projectId: existing.projectId, costCode: existing.costCode },
        data: { approvedCos: { increment: existing.estimatedCost } },
      });

      // Also adjust first Prime Contract line for demo reflection
      const sov = await tx.primeContractLine.findFirst({
        where: { projectId: existing.projectId },
        orderBy: { itemCode: "asc" },
      });
      if (sov) {
        await tx.primeContractLine.update({
          where: { id: sov.id },
          data: { approvedCos: { increment: existing.estimatedCost } },
        });
      }
    }

    return ce;
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "change_events",
    action: "UPDATE",
    entityType: "ChangeEvent",
    entityId: updated.id,
    details:
      status === "APPROVED_CO"
        ? `اعتماد Change Order (${updated.number}) بمبلغ ${updated.estimatedCost.toLocaleString()} وتحديث الميزانية والعقد الرئيسي تلقائيًا`
        : `تحديث حالة ${updated.number} إلى ${status}`,
  });

  return NextResponse.json(updated);
}
