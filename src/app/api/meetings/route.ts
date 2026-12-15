import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("meetings", "STANDARD");
  if (!gate.ok) return gate.response;

  const { itemId, done } = await req.json().catch(() => ({}));
  if (!itemId) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  const updated = await prisma.meetingActionItem.update({
    where: { id: itemId },
    data: { done: Boolean(done) },
  });

  return NextResponse.json(updated);
}
