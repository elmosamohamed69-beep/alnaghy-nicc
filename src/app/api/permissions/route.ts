import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { TOOL_MAP } from "@/lib/tools";

const updatePermissionSchema = z.object({
  userId: z.string().min(1),
  toolKey: z.string().min(1),
  level: z.enum(["NONE", "READ_ONLY", "STANDARD", "ADMIN"]),
});

export async function PUT(req: Request) {
  const gate = await requireToolPermission("directory", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = updatePermissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const { userId, toolKey, level } = parsed.data;
  const tool = TOOL_MAP.get(toolKey);
  if (!tool) {
    return NextResponse.json({ error: "الأداة غير معروفة" }, { status: 400 });
  }

  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) {
    return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
  }

  if (targetUser.isSystemAdmin) {
    return NextResponse.json(
      { error: "لا يمكن تعديل صلاحيات مدير النظام." },
      { status: 400 }
    );
  }

  const previous = await prisma.toolPermission.findUnique({
    where: {
      projectId_userId_toolKey: {
        projectId: gate.session.project.id,
        userId,
        toolKey,
      },
    },
  });

  const updated = await prisma.toolPermission.upsert({
    where: {
      projectId_userId_toolKey: {
        projectId: gate.session.project.id,
        userId,
        toolKey,
      },
    },
    update: { level },
    create: {
      projectId: gate.session.project.id,
      userId,
      toolKey,
      level,
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "directory",
    action: "PERMISSION_CHANGE",
    entityType: "ToolPermission",
    entityId: updated.id,
    details: `تعديل صلاحية "${targetUser.name}" على أداة "${tool.label}" من ${previous?.level ?? "NONE"} إلى ${level}`,
  });

  return NextResponse.json(updated);
}
