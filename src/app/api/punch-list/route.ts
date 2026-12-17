import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  title: z.string().min(3),
  location: z.string().min(2),
  assignedTo: z.string().min(2),
  dueDate: z.string().min(1),
  priority: z.enum(["LOW", "NORMAL", "HIGH"]).default("NORMAL"),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("punch_list", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const count = await prisma.punchItem.count({
    where: { projectId: gate.session.project.id },
  });
  const item = await prisma.punchItem.create({
    data: {
      projectId: gate.session.project.id,
      number: `PUNCH-${String(count + 12).padStart(3, "0")}`,
      title: parsed.data.title,
      location: parsed.data.location,
      assignedTo: parsed.data.assignedTo,
      dueDate: new Date(parsed.data.dueDate),
      priority: parsed.data.priority,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "punch_list",
    action: "CREATE",
    entityType: "PunchItem",
    entityId: item.id,
    details: `إضافة ملاحظة عيب ${item.number}: "${item.title}"`,
  });

  return NextResponse.json(item, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("punch_list", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id, status, repairPhotoRef } = await req.json().catch(() => ({}));
  if (!id || !status) {
    return NextResponse.json({ error: "بيانات غير مكتملة" }, { status: 400 });
  }

  const existing = await prisma.punchItem.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "الملاحظة غير موجودة في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.punchItem.update({
    where: { id: existing.id },
    data: {
      status,
      ...(repairPhotoRef ? { repairPhotoRef } : {}),
      ...(status === "CLOSED" ? { closedAt: new Date() } : { closedAt: null }),
    },
  });

  return NextResponse.json(updated);
}
