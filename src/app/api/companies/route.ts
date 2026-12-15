import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireToolPermission } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getCompanyTypeLabel } from "@/lib/tools";

const createCompanySchema = z.object({
  name: z.string().min(2, "اسم الشركة مطلوب"),
  type: z.enum(["OWNER", "CONSULTANT", "GENERAL_CONTRACTOR", "SUBCONTRACTOR"]),
  specialty: z.string().optional(),
  email: z.string().email("بريد إلكتروني غير صالح").optional().or(z.literal("")),
  phone: z.string().optional(),
});

export async function GET() {
  const gate = await requireToolPermission("directory", "READ_ONLY");
  if (!gate.ok) return gate.response;

  const companies = await prisma.company.findMany({
    where: { projectId: gate.session.project.id },
    include: {
      _count: { select: { users: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(companies);
}

export async function POST(req: Request) {
  const gate = await requireToolPermission("directory", "ADMIN");
  if (!gate.ok) return gate.response;

  const body = await req.json().catch(() => null);
  const parsed = createCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const company = await prisma.company.create({
    data: {
      projectId: gate.session.project.id,
      name: parsed.data.name,
      type: parsed.data.type,
      specialty: parsed.data.specialty || null,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
    },
    include: {
      _count: { select: { users: true } },
    },
  });

  await logAudit({
    projectId: gate.session.project.id,
    userId: gate.session.user.id,
    toolKey: "directory",
    action: "CREATE",
    entityType: "Company",
    entityId: company.id,
    details: `تمت إضافة شركة "${company.name}" (${getCompanyTypeLabel(company.type)})`,
  });

  return NextResponse.json(company, { status: 201 });
}
