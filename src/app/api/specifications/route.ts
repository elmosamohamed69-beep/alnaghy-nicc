import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const createSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("MANUAL"),
    code: z.string().min(2),
    division: z.string().min(2),
    title: z.string().min(2),
    summary: z.string().min(2),
  }),
  z.object({
    mode: z.literal("SYNC_FROM_SUBMITTALS"),
  }),
]);

export async function POST(req: Request) {
  const gate = await requireToolPermission("specifications", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const projectId = gate.session.project.id;

  if (parsed.data.mode === "SYNC_FROM_SUBMITTALS") {
    const subs = await prisma.submittal.findMany({
      where: { projectId },
      select: { specSection: true, title: true, type: true },
    });

    let createdCount = 0;
    for (const s of subs) {
      const code = s.specSection.trim();
      if (!code) continue;
      const existing = await prisma.specSection.findUnique({
        where: { projectId_code: { projectId, code } },
      });
      if (!existing) {
        const divPrefix = code.split(/\s+/)[0] || "00";
        await prisma.specSection.create({
          data: {
            projectId,
            code,
            division: `Division ${divPrefix}`,
            title: `مواصفة القسم ${code} — ${s.title}`,
            summary: `تم توليد هذا القسم تلقائيًا بناءً على الاعتماد (${s.title}) لربط المواصفات بالاعتمادات والجدول الزمني.`,
          },
        });
        createdCount++;
      }
    }

    await logAudit({
      projectId,
      userId: gate.session.user.id,
      toolKey: "specifications",
      action: "CREATE",
      entityType: "SpecSection",
      details: `توليد ${createdCount} قسم مواصفات تلقائيًا من سجل الـ Submittals.`,
    });

    return NextResponse.json({ createdCount });
  }

  const spec = await prisma.specSection.upsert({
    where: {
      projectId_code: { projectId, code: parsed.data.code.trim() },
    },
    update: {
      division: parsed.data.division.trim(),
      title: parsed.data.title.trim(),
      summary: parsed.data.summary.trim(),
    },
    create: {
      projectId,
      code: parsed.data.code.trim(),
      division: parsed.data.division.trim(),
      title: parsed.data.title.trim(),
      summary: parsed.data.summary.trim(),
    },
  });

  await logAudit({
    projectId,
    userId: gate.session.user.id,
    toolKey: "specifications",
    action: "CREATE",
    entityType: "SpecSection",
    entityId: spec.id,
    details: `إضافة/تحديث قسم المواصفات ${spec.code}: ${spec.title}`,
  });

  return NextResponse.json(spec, { status: 201 });
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("specifications", "ADMIN");
  if (!gate.ok) return gate.response;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });
  await prisma.specSection.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });
  return NextResponse.json({ ok: true });
}
