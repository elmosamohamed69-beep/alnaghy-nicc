import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const taskSchema = z.object({
  wbs: z.string().min(1),
  name: z.string().min(2),
  phase: z.string().min(1).default("التنفيذ"),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  plannedPct: z.number().int().min(0).max(100).default(0),
  actualPct: z.number().int().min(0).max(100).default(0),
  isCritical: z.boolean().default(false),
});

const postSchema = z.object({
  tasks: z.array(taskSchema).min(1),
  replaceAll: z.boolean().default(false),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("schedule", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const projectId = gate.session.project.id;

  if (parsed.data.replaceAll) {
    await prisma.scheduleTask.deleteMany({ where: { projectId } });
  }

  for (const t of parsed.data.tasks) {
    await prisma.scheduleTask.upsert({
      where: { projectId_wbs: { projectId, wbs: t.wbs.trim() } },
      update: {
        name: t.name.trim(),
        phase: t.phase.trim(),
        startDate: new Date(t.startDate),
        endDate: new Date(t.endDate),
        plannedPct: t.plannedPct,
        actualPct: t.actualPct,
        isCritical: t.isCritical,
      },
      create: {
        projectId,
        wbs: t.wbs.trim(),
        name: t.name.trim(),
        phase: t.phase.trim(),
        startDate: new Date(t.startDate),
        endDate: new Date(t.endDate),
        plannedPct: t.plannedPct,
        actualPct: t.actualPct,
        isCritical: t.isCritical,
      },
    });
  }

  await logAudit({
    projectId,
    userId: gate.session.user.id,
    toolKey: "schedule",
    action: "CREATE",
    entityType: "ScheduleTask",
    details: `إضافة/استيراد ${parsed.data.tasks.length} نشاط في الجدول الزمني.`,
  });

  return NextResponse.json({ count: parsed.data.tasks.length }, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("schedule", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id, actualPct } = await req.json().catch(() => ({}));
  if (!id || typeof actualPct !== "number") {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const existing = await prisma.scheduleTask.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "النشاط غير موجود في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.scheduleTask.update({
    where: { id: existing.id },
    data: { actualPct: Math.max(0, Math.min(100, Math.round(actualPct))) },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("schedule", "ADMIN");
  if (!gate.ok) return gate.response;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });
  await prisma.scheduleTask.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });
  return NextResponse.json({ ok: true });
}
