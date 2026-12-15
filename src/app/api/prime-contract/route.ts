import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  itemCode: z.string().min(2, "كود البند مطلوب"),
  description: z.string().min(2, "وصف البند مطلوب"),
  unit: z.string().min(1, "الوحدة مطلوبة"),
  quantity: z.number().min(0),
  unitPrice: z.number().min(0),
  billedPct: z.number().min(0).max(100).default(0),
});

const patchSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(2).optional(),
  unit: z.string().min(1).optional(),
  quantity: z.number().min(0).optional(),
  unitPrice: z.number().min(0).optional(),
  billedPct: z.number().min(0).max(100).optional(),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("prime_contract", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const line = await prisma.primeContractLine.create({
    data: {
      projectId: gate.session.project.id,
      ...parsed.data,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "prime_contract",
    action: "CREATE",
    entityType: "PrimeContractLine",
    entityId: line.id,
    details: `إضافة بند في العقد الرئيسي ${line.itemCode}: "${line.description}"`,
  });

  return NextResponse.json(line, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("prime_contract", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const existing = await prisma.primeContractLine.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) return NextResponse.json({ error: "غير موجود" }, { status: 404 });

  const updated = await prisma.primeContractLine.update({
    where: { id },
    data: rest,
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "prime_contract",
    action: "UPDATE",
    entityType: "PrimeContractLine",
    entityId: updated.id,
    details: `تحديث بند العقد الرئيسي ${updated.itemCode} (نسبة الصرف: ${updated.billedPct}%)`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("prime_contract", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  await prisma.primeContractLine.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });

  return NextResponse.json({ ok: true });
}
