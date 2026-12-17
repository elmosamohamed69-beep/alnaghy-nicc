import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  costCode: z.string().min(2, "كود التكلفة مطلوب"),
  description: z.string().min(2, "وصف البند مطلوب"),
  originalBudget: z.number().min(0),
  committedCost: z.number().min(0).default(0),
  actualCost: z.number().min(0).default(0),
});

const patchSchema = z.object({
  id: z.string().min(1),
  costCode: z.string().min(2).optional(),
  description: z.string().min(2).optional(),
  originalBudget: z.number().min(0).optional(),
  committedCost: z.number().min(0).optional(),
  actualCost: z.number().min(0).optional(),
});

const bulkSchema = z.object({
  items: z.array(createSchema).min(1),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("budget", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const projectId = gate.session.project.id;

  // Bulk Excel BOQ import
  if (Array.isArray(body?.items)) {
    const parsedBulk = bulkSchema.safeParse(body);
    if (!parsedBulk.success) {
      return NextResponse.json({ error: "بيانات ملف المقايسة غير صالحة" }, { status: 400 });
    }
    for (const item of parsedBulk.data.items) {
      const code = item.costCode.trim();
      const master = await prisma.costCode.upsert({
        where: { projectId_code: { projectId, code } },
        update: { name: item.description.trim() },
        create: {
          projectId,
          code,
          division: code.split("-")[0] || "عام",
          name: item.description.trim(),
        },
      });
      await prisma.budgetLine.upsert({
        where: { projectId_costCode: { projectId, costCode: code } },
        update: {
          costCodeId: master.id,
          description: item.description.trim(),
          originalBudget: item.originalBudget,
          committedCost: item.committedCost,
          actualCost: item.actualCost,
        },
        create: {
          projectId,
          costCodeId: master.id,
          costCode: code,
          description: item.description.trim(),
          originalBudget: item.originalBudget,
          committedCost: item.committedCost,
          actualCost: item.actualCost,
        },
      });
    }
    await logAudit({
      projectId,
      userId: gate.session.user.id,
      toolKey: "budget",
      action: "CREATE",
      entityType: "BudgetBOQ",
      details: `استيراد ومعالجة مقايسة Excel بعدد ${parsedBulk.data.items.length} بند وتحديث أكواد التكلفة تلقائيًا.`,
    });
    return NextResponse.json({ count: parsedBulk.data.items.length }, { status: 201 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }
  const exists = await prisma.budgetLine.findUnique({
    where: { projectId_costCode: { projectId, costCode: parsed.data.costCode.trim() } },
  });
  if (exists) {
    return NextResponse.json(
      { error: "كود التكلفة موجود بالفعل في هذا المشروع" },
      { status: 409 }
    );
  }

  const line = await prisma.budgetLine.create({
    data: {
      projectId,
      costCode: parsed.data.costCode.trim(),
      description: parsed.data.description.trim(),
      originalBudget: parsed.data.originalBudget,
      committedCost: parsed.data.committedCost,
      actualCost: parsed.data.actualCost,
    },
  });

  await logAudit({
    projectId,
    userId: gate.session.user.id,
    toolKey: "budget",
    action: "CREATE",
    entityType: "BudgetLine",
    entityId: line.id,
    details: `إضافة بند ميزانية ${line.costCode} ("${line.description}") بقيمة ${line.originalBudget.toLocaleString()} ج.م`,
  });

  return NextResponse.json(line, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("budget", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const existing = await prisma.budgetLine.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "البند غير موجود" }, { status: 404 });
  }

  const updated = await prisma.budgetLine.update({
    where: { id },
    data: rest,
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "budget",
    action: "UPDATE",
    entityType: "BudgetLine",
    entityId: updated.id,
    details: `تحديث بند الميزانية ${updated.costCode} — المصروف الفعلي: ${updated.actualCost.toLocaleString()} ج.م`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("budget", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  const existing = await prisma.budgetLine.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) return NextResponse.json({ error: "البند غير موجود" }, { status: 404 });

  await prisma.budgetLine.delete({ where: { id } });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "budget",
    action: "DELETE",
    entityType: "BudgetLine",
    entityId: id,
    details: `حذف بند الميزانية ${existing.costCode}`,
  });

  return NextResponse.json({ ok: true });
}
