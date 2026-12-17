import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  vendorName: z.string().min(2),
  periodLabel: z.string().min(2),
  workCompleted: z.number().min(0),
  retainagePct: z.number().min(0).max(30).default(10),
  previouslyPaid: z.number().min(0).default(0),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("pay_applications", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const count = await prisma.payApplication.count({
    where: { projectId: gate.session.project.id },
  });
  const pa = await prisma.payApplication.create({
    data: {
      projectId: gate.session.project.id,
      number: `PA-${String(count + 5).padStart(3, "0")}`,
      ...parsed.data,
      status: "SUBMITTED",
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "pay_applications",
    action: "CREATE",
    entityType: "PayApplication",
    entityId: pa.id,
    details: `إنشاء مستخلص ${pa.number} لشركة "${pa.vendorName}" عن فترة ${pa.periodLabel}`,
  });

  return NextResponse.json(pa, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("pay_applications", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !["APPROVED", "ACCOUNTING"].includes(status)) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const existing = await prisma.payApplication.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "المستخلص غير موجود في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.payApplication.update({
    where: { id: existing.id },
    data: { status },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "pay_applications",
    action: "UPDATE",
    entityType: "PayApplication",
    entityId: updated.id,
    details:
      status === "ACCOUNTING"
        ? `ترحيل المستخلص ${updated.number} إلى المحاسبة للصرف`
        : `اعتماد المستخلص ${updated.number}`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("pay_applications", "ADMIN");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  await prisma.payApplication.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });

  return NextResponse.json({ ok: true });
}
