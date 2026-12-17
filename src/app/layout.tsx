import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { getSessionContext } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "ALNAGHY - NICC | للإنشاءات والمقاولات العمومية المتكاملة",
  description:
    "منصة إدارة مشاريع الإنشاءات والمقاولات المتكاملة: الدليل، الصلاحيات، المخططات، RFIs، Submittals، أدوات الموقع، والمالية.",
  icons: {
    icon: "/logo.png",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionContext();
  const projects = session
    ? await prisma.project.findMany({
        where: session.user.isSystemAdmin
          ? undefined
          : {
              OR: [
                { companies: { some: { id: session.user.company.id } } },
                {
                  permissions: {
                    some: {
                      userId: session.user.id,
                      level: { not: "NONE" },
                    },
                  },
                },
              ],
            },
        select: { id: true, name: true, code: true },
        orderBy: { createdAt: "asc" },
      })
    : [];
  const users =
    session && session.user.isSystemAdmin && process.env.NODE_ENV !== "production"
      ? await prisma.user.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            roleTitle: true,
            isSystemAdmin: true,
            company: { select: { name: true, type: true } },
          },
          orderBy: { createdAt: "asc" },
        })
      : [];

  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AppShell
          session={session}
          projects={projects}
          users={users}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
