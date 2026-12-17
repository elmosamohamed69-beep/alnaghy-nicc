import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const gate = await requireToolPermission("photos", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const photos = await prisma.photo.findMany({
    where: { projectId: gate.session.project.id },
    orderBy: { takenAt: "desc" },
  });

  return NextResponse.json(photos);
}

const createPhotoSchema = z.object({
  title: z.string().min(2, "عنوان الصورة مطلوب"),
  album: z.string().min(1, "الألبوم مطلوب"),
  location: z.string().min(1, "الموقع مطلوب"),
  drawingRef: z.string().optional().nullable(),
  imageUrl: z.string().min(1, "يرجى رفع ملف الصورة"),
  takenAt: z.string().optional(),
  accentColor: z.string().optional(),
});

export async function POST(req: Request) {
  const gate = await requireToolPermission("photos", "STANDARD");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createPhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const photo = await prisma.photo.create({
    data: {
      projectId: gate.session.project.id,
      title: data.title,
      album: data.album,
      location: data.location,
      drawingRef: data.drawingRef || null,
      imageUrl: data.imageUrl,
      accentColor: data.accentColor || "#0B314A",
      takenAt: data.takenAt ? new Date(data.takenAt) : new Date(),
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "photos",
    action: "CREATE",
    entityType: "Photo",
    entityId: photo.id,
    details: `رفع صورة موقع جديدة "${photo.title}" في ألبوم ${photo.album}`,
  });

  return NextResponse.json(photo, { status: 201 });
}

export async function DELETE(req: Request) {
  const gate = await requireToolPermission("photos", "ADMIN");
  if (!gate.ok) return gate.response;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });
  }

  await prisma.photo.deleteMany({
    where: { id, projectId: gate.session.project.id },
  });

  return NextResponse.json({ ok: true });
}
