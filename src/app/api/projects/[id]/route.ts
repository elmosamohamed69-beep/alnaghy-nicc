import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().min(2).optional(),
  status: z.enum(["PLANNING", "ACTIVE", "ON_HOLD", "CLOSED"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session?.user.isSystemAdmin) {
    return NextResponse.json(
      { error: "تعديل بيانات المشروع متاح لمدير النظام فقط." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const data = parsed.data;
  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.address !== undefined ? { address: data.address } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.startDate !== undefined
        ? { startDate: new Date(data.startDate) }
        : {}),
      ...(data.endDate !== undefined ? { endDate: new Date(data.endDate) } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
    },
  });

  await logAudit({
    projectId: updated.id,
    userId: session.user.id,
    toolKey: "directory",
    action: "UPDATE",
    entityType: "Project",
    entityId: updated.id,
    details: `تم تحديث بيانات مشروع "${updated.name}"`,
  });

  return NextResponse.json(updated);
}
