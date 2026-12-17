import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const confirmItemSchema = z.object({
  number: z.string().min(1, "رقم اللوحة مطلوب"),
  title: z.string().min(2, "عنوان اللوحة مطلوب"),
  discipline: z.enum([
    "ARCHITECTURAL",
    "STRUCTURAL",
    "MECHANICAL",
    "ELECTRICAL",
    "PLUMBING",
  ]),
  revisionNo: z.string().min(1, "رقم الإصدار مطلوب"),
  fileName: z.string().min(1),
  fileUrl: z.string().optional().nullable(),
  dwgFileName: z.string().optional().nullable(),
  dwgFileUrl: z.string().optional().nullable(),
  fileSize: z.number().int().min(0).default(0),
  notes: z.string().optional(),
});

const batchUploadSchema = z.object({
  items: z.array(confirmItemSchema).min(1, "يجب تأكيد لوحة واحدة على الأقل"),
});

export async function GET(req: Request) {
  const gate = await requireToolPermission("drawings", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const { searchParams } = new URL(req.url);
  const discipline = searchParams.get("discipline");
  const q = searchParams.get("q")?.trim();

  const drawings = await prisma.drawing.findMany({
    where: {
      projectId: gate.session.project.id,
      ...(discipline && discipline !== "ALL" ? { discipline } : {}),
      ...(q
        ? {
            OR: [{ number: { contains: q } }, { title: { contains: q } }],
          }
        : {}),
    },
    include: {
      revisions: {
        orderBy: { revisionIndex: "desc" },
        include: {
          uploadedBy: { select: { name: true } },
          _count: { select: { markups: true, downloads: true } },
        },
      },
    },
    orderBy: { number: "asc" },
  });

  return NextResponse.json(drawings);
}

/**
 * Confirm batch or single drawing upload after Title Block review screen.
 * If drawing number already exists in this project, automatically archives
 * the previous current revision and creates a new Current revision.
 */
export async function POST(req: Request) {
  const gate = await requireToolPermission("drawings", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = batchUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const projectId = gate.session.project.id;
  const userId = gate.session.user.id;

  const results: {
    drawingId: string;
    number: string;
    revisionNo: string;
    action: "NEW_DRAWING" | "NEW_REVISION";
  }[] = [];

  for (const item of parsed.data.items) {
    const normalizedNumber = item.number.trim().toUpperCase();

    const existing = await prisma.drawing.findUnique({
      where: {
        projectId_number: {
          projectId,
          number: normalizedNumber,
        },
      },
      include: {
        revisions: { orderBy: { revisionIndex: "desc" }, take: 1 },
      },
    });

    if (!existing) {
      const created = await prisma.drawing.create({
        data: {
          projectId,
          number: normalizedNumber,
          title: item.title.trim(),
          discipline: item.discipline,
        },
      });

      await prisma.drawingRevision.create({
        data: {
          drawingId: created.id,
          revisionNo: item.revisionNo.trim(),
          revisionIndex: 0,
          isCurrent: true,
          status: "CURRENT",
          fileName: item.fileName,
          fileUrl: item.fileUrl || null,
          dwgFileName: item.dwgFileName || null,
          dwgFileUrl: item.dwgFileUrl || null,
          fileSize: item.fileSize,
          notes: item.notes || "إصدار أول بعد مراجعة Title Block.",
          uploadedById: userId,
        },
      });

      results.push({
        drawingId: created.id,
        number: normalizedNumber,
        revisionNo: item.revisionNo.trim(),
        action: "NEW_DRAWING",
      });
    } else {
      // Archive previous current revision (never delete!)
      await prisma.drawingRevision.updateMany({
        where: { drawingId: existing.id, isCurrent: true },
        data: { isCurrent: false, status: "ARCHIVED" },
      });

      const nextIndex = (existing.revisions[0]?.revisionIndex ?? -1) + 1;

      await prisma.drawingRevision.create({
        data: {
          drawingId: existing.id,
          revisionNo: item.revisionNo.trim(),
          revisionIndex: nextIndex,
          isCurrent: true,
          status: "CURRENT",
          fileName: item.fileName,
          fileUrl: item.fileUrl || null,
          dwgFileName: item.dwgFileName || null,
          dwgFileUrl: item.dwgFileUrl || null,
          fileSize: item.fileSize,
          notes:
            item.notes ||
            `إصدار جديد — تم حفظ النسخة السابقة في الأرشيف تلقائيًا.`,
          uploadedById: userId,
        },
      });

      // Keep title/discipline synced if corrected during review
      await prisma.drawing.update({
        where: { id: existing.id },
        data: { title: item.title.trim(), discipline: item.discipline },
      });

      results.push({
        drawingId: existing.id,
        number: normalizedNumber,
        revisionNo: item.revisionNo.trim(),
        action: "NEW_REVISION",
      });
    }
  }

  const newCount = results.filter((r) => r.action === "NEW_DRAWING").length;
  const revCount = results.filter((r) => r.action === "NEW_REVISION").length;

  await logAudit({
    projectId,
    userId,
    toolKey: "drawings",
    action: "CREATE",
    entityType: "DrawingBatch",
    details: `تم تأكيد رفع ${results.length} لوحة (${newCount} جديدة، ${revCount} إصدارات محدثة مع أرشفة السابق).`,
  });

  return NextResponse.json({ results }, { status: 201 });
}
