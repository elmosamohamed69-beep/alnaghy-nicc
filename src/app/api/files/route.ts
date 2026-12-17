import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB per file

export async function POST(req: Request) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولًا" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "لم يتم إرفاق ملف" }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "حجم الملف يتجاوز الحد المسموح (15 ميجابايت)" },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType =
    file.type ||
    (file.name.toLowerCase().endsWith(".pdf")
      ? "application/pdf"
      : file.name.toLowerCase().endsWith(".dwg")
      ? "application/acad"
      : "application/octet-stream");

  const stored = await prisma.storedFile.create({
    data: {
      projectId: session.project.id,
      fileName: file.name,
      mimeType,
      size: file.size,
      data: buffer,
    },
  });

  return NextResponse.json(
    {
      id: stored.id,
      fileName: stored.fileName,
      mimeType: stored.mimeType,
      size: stored.size,
      url: `/api/files/${stored.id}`,
    },
    { status: 201 }
  );
}
