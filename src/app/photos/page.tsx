import { Camera, MapPin, FileSpreadsheet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionContext, hasPermission } from "@/lib/permissions";
import { AccessDenied } from "@/components/AccessDenied";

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
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
          <Camera className="h-6 w-6 text-amber-600" />
          صور الموقع (Photos)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          صور مصنفة بالألبوم والتاريخ والموقع ومرتبطة بالمخططات.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {photos.map((p) => (
          <div
            key={p.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${p.accentColor}22, ${p.accentColor}55)`,
              }}
              className="flex h-36 flex-col items-center justify-center gap-2 p-4 text-center"
            >
              <Camera
                style={{ color: p.accentColor }}
                className="h-9 w-9 opacity-80"
              />
              <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-800">
                {p.album}
              </span>
            </div>
            <div className="p-4 space-y-2">
              <div className="text-sm font-bold text-slate-900">{p.title}</div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {p.location}
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                <span>{new Date(p.takenAt).toLocaleDateString("ar-EG")}</span>
                {p.drawingRef && (
                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-700">
                    <FileSpreadsheet className="h-3 w-3" />
                    {p.drawingRef}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
