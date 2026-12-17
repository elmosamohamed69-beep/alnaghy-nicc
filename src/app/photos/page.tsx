import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";
import { PhotosClient } from "@/components/PhotosClient";

export const dynamic = "force-dynamic";

export default async function PhotosPage() {
  const session = await getSessionContext();
  if (!session) return null;
  if (!hasPermission(session.permissions, "photos", "READ_ONLY")) {
    return (
      <AccessDenied
        toolLabel="الصور (Photos)"
        currentLevel={session.permissions.photos ?? "NONE"}
        requiredLevel="READ_ONLY"
      />
    );
  }

  const photos = await prisma.photo.findMany({
    where: { projectId: session.project.id },
    orderBy: { takenAt: "desc" },
  });

  return (
    <PhotosClient
      initialPhotos={photos.map((p) => ({
        ...p,
        takenAt: p.takenAt.toISOString(),
      }))}
      canCreate={hasPermission(session.permissions, "photos", "STANDARD")}
      canAdmin={hasPermission(session.permissions, "photos", "ADMIN")}
    />
  );
}
