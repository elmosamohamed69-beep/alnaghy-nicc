import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { verifySessionValue } from "./auth";
import { PERMISSION_RANK, PermissionLevel, TOOLS, TOOL_MAP } from "./tools";

export const ACTIVE_USER_COOKIE = "nicc_active_user_id";
export const ACTIVE_PROJECT_COOKIE = "nicc_active_project_id";

export interface SessionContext {
  project: {
    id: string;
    name: string;
    code: string;
    address: string;
    status: string;
    startDate: Date;
    endDate: Date;
    description: string | null;
    organization: {
      id: string;
      name: string;
      plan: string;
      status: string;
      maxProjects: number;
      maxUsers: number;
      maxStorageMb: number;
      expiresAt: Date | null;
      isBlocked: boolean;
    } | null;
  };
  user: {
    id: string;
    name: string;
    email: string;
    roleTitle: string;
    isSystemAdmin: boolean;
    company: {
      id: string;
      name: string;
      type: string;
      specialty: string | null;
    };
  };
  permissions: Record<string, PermissionLevel>;
}

/**
 * Resolve active project & active user strictly from signed session cookies.
 * Returns null if unauthenticated, cookie signature is invalid, or user is inactive.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const projectIdCookie = cookieStore.get(ACTIVE_PROJECT_COOKIE)?.value;
  const rawUserCookie = cookieStore.get(ACTIVE_USER_COOKIE)?.value;
  const userIdCookie = verifySessionValue(rawUserCookie);
  if (!userIdCookie) return null;

  const user = await prisma.user.findUnique({
    where: { id: userIdCookie },
    include: { company: true },
  });
  if (!user || !user.isActive) return null;

  let project = projectIdCookie
    ? await prisma.project.findUnique({
        where: { id: projectIdCookie },
        include: { organization: true },
      })
    : null;
  if (!project) {
    project = await prisma.project.findUnique({
      where: { id: user.company.projectId },
      include: { organization: true },
    });
  }
  if (!project) {
    project = await prisma.project.findFirst({
      include: { organization: true },
      orderBy: { createdAt: "asc" },
    });
  }
  if (!project) return null;

  const permissions = await getUserPermissionMap(project.id, user.id, user.isSystemAdmin);

  const org = project.organization
    ? {
        id: project.organization.id,
        name: project.organization.name,
        plan: project.organization.plan,
        status: project.organization.status,
        maxProjects: project.organization.maxProjects,
        maxUsers: project.organization.maxUsers,
        maxStorageMb: project.organization.maxStorageMb,
        expiresAt: project.organization.expiresAt,
        isBlocked:
          project.organization.status !== "ACTIVE" ||
          (project.organization.expiresAt !== null &&
            project.organization.expiresAt.getTime() < Date.now()),
      }
    : null;

  return {
    project: {
      id: project.id,
      name: project.name,
      code: project.code,
      address: project.address,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      description: project.description,
      organization: org,
    },
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      roleTitle: user.roleTitle,
      isSystemAdmin: user.isSystemAdmin,
      company: {
        id: user.company.id,
        name: user.company.name,
        type: user.company.type,
        specialty: user.company.specialty,
      },
    },
    permissions,
  };
}

export async function getUserPermissionMap(
  projectId: string,
  userId: string,
  isSystemAdmin: boolean
): Promise<Record<string, PermissionLevel>> {
  const map: Record<string, PermissionLevel> = {};
  if (isSystemAdmin) {
    for (const tool of TOOLS) {
      map[tool.key] = "ADMIN";
    }
    return map;
  }

  for (const tool of TOOLS) {
    map[tool.key] = "NONE";
  }

  const rows = await prisma.toolPermission.findMany({
    where: { projectId, userId },
  });
  for (const row of rows) {
    map[row.toolKey] = row.level as PermissionLevel;
  }
  return map;
}

export function hasPermission(
  permissions: Record<string, PermissionLevel>,
  toolKey: string,
  minLevel: PermissionLevel
): boolean {
  const current = permissions[toolKey] ?? "NONE";
  return PERMISSION_RANK[current] >= PERMISSION_RANK[minLevel];
}

/**
 * Server-side permission gate for API routes.
 * Returns either `{ ok: true, session }` or `{ ok: false, response: 401/403 }`.
 */
export async function requireToolPermission(
  toolKey: string,
  minLevel: PermissionLevel
): Promise<
  | { ok: true; session: SessionContext }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionContext();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "يجب تسجيل الدخول أولاً." },
        { status: 401 }
      ),
    };
  }

  if (session.project.organization?.isBlocked && !session.user.isSystemAdmin) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "تم تعليق أو انتهاء اشتراك المؤسسة الخاصة بهذا المشروع. يرجى التواصل مع مدير النظام لتجديد الباقة.",
        },
        { status: 403 }
      ),
    };
  }

  if (!hasPermission(session.permissions, toolKey, minLevel)) {
    const toolLabel = TOOL_MAP.get(toolKey)?.label ?? toolKey;
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `ليس لديك صلاحية كافية على أداة "${toolLabel}". المطلوب: ${minLevel} (صلاحيتك الحالية: ${session.permissions[toolKey] ?? "NONE"}).`,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
