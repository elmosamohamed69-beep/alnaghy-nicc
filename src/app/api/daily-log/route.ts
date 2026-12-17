import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  weather: z.string().min(1),
  temperature: z.string().min(1),
  workSummary: z.string().min(3),
  equipment: z.string().optional(),
  visitors: z.string().optional(),
  incidents: z.string().optional(),
  laborNotes: z.string().min(2),
  totalWorkers: z.number().int().min(0),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("daily_log", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const log = await prisma.dailyLog.create({
    data: {
      projectId: gate.session.project.id,
      logDate: new Date(),
      ...parsed.data,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "daily_log",
    action: "CREATE",
    entityType: "DailyLog",
    entityId: log.id,
    details: `تسجيل تقرير يومي جديد (${log.totalWorkers} عامل — ${log.weather})`,
  });

  return NextResponse.json(log, { status: 201 });
}

export async function PATCH(req: Request) {
  const gate = await requireToolPermission("daily_log", "STANDARD");
  if (!gate.ok) return gate.response;

  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });

  const existing = await prisma.dailyLog.findFirst({
    where: { id, projectId: gate.session.project.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "السجل غير موجود في هذا المشروع" }, { status: 404 });
  }

  const updated = await prisma.dailyLog.update({
    where: { id: existing.id },
    data: {
      status: "SIGNED_CLOSED",
      signedByName: gate.session.user.name,
      signedAt: new Date(),
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "daily_log",
    action: "UPDATE",
    entityType: "DailyLog",
    entityId: updated.id,
    details: `تم إغلاق وتوقيع التقرير اليومي بواسطة ${gate.session.user.name}`,
  });

  return NextResponse.json(updated);
}
