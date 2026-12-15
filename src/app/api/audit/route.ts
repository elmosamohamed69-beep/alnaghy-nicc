import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";

export async function GET() {
  const gate = await requireToolPermission("audit", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const logs = await prisma.auditLog.findMany({
    where: { projectId: gate.session.project.id },
    include: {
      user: { select: { name: true, roleTitle: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(logs);
}
