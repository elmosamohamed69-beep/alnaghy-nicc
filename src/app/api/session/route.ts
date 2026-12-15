import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionValue } from "@/lib/auth";
import {
  ACTIVE_PROJECT_COOKIE,
  ACTIVE_USER_COOKIE,
  getSessionContext,
} from "@/lib/permissions";

export async function GET() {
  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "No session available" }, { status: 401 });
  }
  return NextResponse.json(session);
}

const switchSchema = z.object({
  userId: z.string().optional(),
  projectId: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const current = await getSessionContext();
  const cookieStore = await cookies();

  if (parsed.data.userId) {
    // Only allow impersonating other roles if system admin or in local dev mode
    if (
      process.env.NODE_ENV === "production" &&
      !current?.user.isSystemAdmin
    ) {
      return NextResponse.json(
        { error: "تبديل المستخدم متاح لمدير النظام فقط" },
        { status: 403 }
      );
    }
    const user = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
    });
    if (!user) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }
    cookieStore.set(ACTIVE_USER_COOKIE, signSessionValue(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
  }

  if (parsed.data.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: parsed.data.projectId },
    });
    if (!project) {
      return NextResponse.json({ error: "المشروع غير موجود" }, { status: 404 });
    }
    cookieStore.set(ACTIVE_PROJECT_COOKIE, project.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
  }

  const updated = await getSessionContext();
  return NextResponse.json(updated);
}
