import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createInspectionSchema = z.object({
  title: z.string().min(2),
  location: z.string().min(2),
  category: z.string().min(2),
  items: z.array(z.string().min(2)).min(1),
});

const addItemSchema = z.object({
  inspectionId: z.string().min(1),
  label: z.string().min(2),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("inspections", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);

  // Support adding a single checklist item to an existing inspection
  if (body?.inspectionId) {
    const parsedItem = addItemSchema.safeParse(body);
    if (!parsedItem.success) {
      return NextResponse.json({ error: "نص البند مطلوب" }, { status: 400 });
    }
    const item = await prisma.inspectionItem.create({
      data: {
        inspectionId: parsedItem.data.inspectionId,
        label: parsedItem.data.label.trim(),
        result: "PENDING",
      },
    });
    return NextResponse.json(item, { status: 201 });
  }

  const parsed = createInspectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الفحص غير صالحة" }, { status: 400 });
  }

  const count = await prisma.inspection.count({
    where: { projectId: gate.session.project.id },
  });
  const ins = await prisma.inspection.create({
    data: {
      projectId: gate.session.project.id,
      number: `INS-${String(count + 1).padStart(3, "0")}`,
      title: parsed.data.title.trim(),
      location: parsed.data.location.trim(),
      category: parsed.data.category.trim(),
      inspectorName: gate.session.user.name,
      items: {
        create: parsed.data.items.map((label) => ({
          label: label.trim(),
          result: "PENDING",
        })),
      },
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "inspections",
    action: "CREATE",
    entityType: "Inspection",
    entityId: ins.id,
    details: `إنشاء قائمة فحص ${ins.number}: "${ins.title}" (${parsed.data.items.length} بنود)`,
  });

  return NextResponse.json(ins, { status: 201 });
}

const patchSchema = z.object({
  itemId: z.string().min(1),
  result: z.enum(["PENDING", "PASS", "FAIL"]),
  note: z.string().optional(),
});

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("inspections", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const existingItem = await prisma.inspectionItem.findFirst({
    where: {
      id: parsed.data.itemId,
      inspection: { projectId: gate.session.project.id },
    },
  });
  if (!existingItem) {
    return NextResponse.json({ error: "البند غير موجود في هذا المشروع" }, { status: 404 });
  }

  const item = await prisma.inspectionItem.update({
    where: { id: existingItem.id },
    data: {
      result: parsed.data.result,
      ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}),
    },
  });

  // Update parent inspection status automatically
  const allItems = await prisma.inspectionItem.findMany({
    where: { inspectionId: item.inspectionId },
  });
  const hasFail = allItems.some((i) => i.result === "FAIL");
  const allDone = allItems.every((i) => i.result !== "PENDING");

  await prisma.inspection.update({
    where: { id: item.inspectionId },
    data: {
      status: hasFail ? "FAILED" : allDone ? "PASSED" : "IN_PROGRESS",
    },
  });

  return NextResponse.json(item);
}
