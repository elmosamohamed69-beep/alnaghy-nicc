import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  number: z.string().min(2, "رقم العقد مطلوب"),
  vendorName: z.string().min(2, "اسم المقاول أو المورد مطلوب"),
  specialty: z.string().min(2, "التخصص مطلوب"),
  costCode: z.string().min(2, "كود التكلفة مطلوب"),
  originalValue: z.number().min(0),
  retainagePct: z.number().min(0).max(30).default(10),
  contractFileName: z.string().optional().nullable(),
  contractFileUrl: z.string().optional().nullable(),
  boqFileName: z.string().optional().nullable(),
  boqFileUrl: z.string().optional().nullable(),
  boqSummary: z.string().optional().nullable(),
});

const patchSchema = z.object({
  id: z.string().min(1),
  vendorName: z.string().min(2).optional(),
  specialty: z.string().min(2).optional(),
  costCode: z.string().min(2).optional(),
  originalValue: z.number().min(0).optional(),
  approvedCos: z.number().min(0).optional(),
  retainagePct: z.number().min(0).max(30).optional(),
  status: z.enum(["ACTIVE", "CLOSED"]).optional(),
  contractFileName: z.string().optional().nullable(),
  contractFileUrl: z.string().optional().nullable(),
  boqFileName: z.string().optional().nullable(),
  boqFileUrl: z.string().optional().nullable(),
  boqSummary: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("commitments", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const row = await prisma.commitment.create({
    data: {
      projectId: gate.session.project.id,
      ...parsed.data,
      status: "ACTIVE",
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "commitments",
    action: "CREATE",
    entityType: "Commitment",
    entityId: row.id,
    details: `إضافة عقد باطن/أمر شراء ${row.number} لشركة "${row.vendorName}" بقيمة ${row.originalValue.toLocaleString()} ج.م`,
  });

  return NextResponse.json(row, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("commitments", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  const existing = await prisma.commitment.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) return NextResponse.json({ error: "غير موجود" }, { status: 404 });

  const updated = await prisma.commitment.update({ where: { id }, data: rest });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "commitments",
    action: "UPDATE",
    entityType: "Commitment",
    entityId: updated.id,
    details: `تحديث العقد ${updated.number} (${updated.vendorName})`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("commitments", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  await prisma.commitment.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });

  return NextResponse.json({ ok: true });
}
