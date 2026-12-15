import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACTIVE_USER_COOKIE } from "@/lib/permissions";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_USER_COOKIE);
  return NextResponse.json({ ok: true });
}
