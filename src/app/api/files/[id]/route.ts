import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionContext } from "@/lib/permissions";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await params;
  const file = await prisma.storedFile.findFirst({
    where: { id, projectId: session.project.id },
  });
  if (!file) {
    return NextResponse.json({ error: "الملف غير موجود" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const forceDownload = searchParams.get("download") === "1";
  const isInline =
    !forceDownload &&
    (file.mimeType.includes("pdf") || file.mimeType.startsWith("image/"));

  const encodedName = encodeURIComponent(file.fileName);

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename*=UTF-8''${encodedName}`,
      "Content-Length": String(file.size),
    },
  });
}
