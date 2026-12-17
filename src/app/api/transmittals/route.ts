import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  subject: z.string().min(2),
  fromCompany: z.string().min(2),
  toCompany: z.string().min(2),
  contents: z.string().min(2),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("transmittals", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات المراسلة غير صالحة" }, { status: 400 });
  }

  const count = await prisma.transmittal.count({
    where: { projectId: gate.session.project.id },
  });

  const trn = await prisma.transmittal.create({
    data: {
      projectId: gate.session.project.id,
      number: `TRN-${String(count + 1).padStart(3, "0")}`,
      subject: parsed.data.subject.trim(),
      fromCompany: parsed.data.fromCompany.trim(),
      toCompany: parsed.data.toCompany.trim(),
      contents: parsed.data.contents.trim(),
      status: "SENT",
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "transmittals",
    action: "CREATE",
    entityType: "Transmittal",
    entityId: trn.id,
    details: `إرسال منقول/مراسلة ${trn.number}: "${trn.subject}" إلى ${trn.toCompany}`,
  });

  return NextResponse.json(trn, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("transmittals", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !["SENT", "RECEIVED"].includes(status)) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const existing = await prisma.transmittal.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "المراسلة غير موجودة في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.transmittal.update({
    where: { id: existing.id },
    data: { status },
  });
  return NextResponse.json(updated);
}
