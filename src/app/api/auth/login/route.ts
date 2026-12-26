import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionValue, verifyPassword } from "@/lib/auth";
import { ACTIVE_PROJECT_COOKIE, ACTIVE_USER_COOKIE } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email("أدخل بريدًا إلكترونيًا صالحًا"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.trim().toLowerCase() },
      include: { company: true },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "تم إيقاف صلاحية دخول هذا الموظف — تواصل مع م. محمود الامام" },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_USER_COOKIE, signSessionValue(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    cookieStore.set(ACTIVE_PROJECT_COOKIE, user.company.projectId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });

    await logAudit({
      projectId: user.company.projectId,
      userId: user.id,
      toolKey: "directory",
      action: "UPDATE",
      entityType: "AuthSession",
      entityId: user.id,
      details: `تسجيل دخول ناجح للمستخدم "${user.name}" (${user.roleTitle})`,
    });

    return NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, roleTitle: user.roleTitle },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "تعذر الاتصال بقاعدة البيانات حالياً — تأكد من تشغيل قاعدة البيانات على Supabase" },
      { status: 503 }
    );
  }
}
