import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";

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

  const item = await prisma.inspectionItem.update({
    where: { id: parsed.data.itemId },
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
