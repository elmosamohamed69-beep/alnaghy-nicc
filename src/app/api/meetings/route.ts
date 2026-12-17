import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createMeetingSchema = z.object({
  title: z.string().min(2),
  date: z.string().min(1),
  location: z.string().min(2),
  attendees: z.string().min(2),
  minutes: z.string().min(3),
  actionItems: z
    .array(
      z.object({
        task: z.string().min(2),
        owner: z.string().min(2),
        dueDate: z.string().min(1),
      })
    )
    .default([]),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("meetings", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createMeetingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الاجتماع غير صالحة" }, { status: 400 });
  }

  const count = await prisma.meeting.count({
    where: { projectId: gate.session.project.id },
  });

  const meeting = await prisma.meeting.create({
    data: {
      projectId: gate.session.project.id,
      number: `MTG-${String(count + 1).padStart(3, "0")}`,
      title: parsed.data.title.trim(),
      date: new Date(parsed.data.date),
      location: parsed.data.location.trim(),
      attendees: parsed.data.attendees.trim(),
      minutes: parsed.data.minutes.trim(),
      items: {
        create: parsed.data.actionItems.map((i) => ({
          task: i.task.trim(),
          owner: i.owner.trim(),
          dueDate: new Date(i.dueDate),
        })),
      },
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "meetings",
    action: "CREATE",
    entityType: "Meeting",
    entityId: meeting.id,
    details: `تسجيل محضر اجتماع ${meeting.number}: "${meeting.title}"`,
  });

  return NextResponse.json(meeting, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("meetings", "STANDARD");
  if (!gate.ok) return gate.response;

  const { itemId, done } = await req.json().catch(() => ({}));
  if (!itemId) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  const existingItem = await prisma.meetingActionItem.findFirst({
    where: {
      id: itemId,
      meeting: { projectId: gate.session.project.id },
    },
  });
  if (!existingItem) {
    return NextResponse.json({ error: "البند غير موجود في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.meetingActionItem.update({
    where: { id: existingItem.id },
    data: { done: Boolean(done) },
  });

  return NextResponse.json(updated);
}
