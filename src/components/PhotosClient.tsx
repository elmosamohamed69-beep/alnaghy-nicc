"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  MapPin,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
  X,
  ExternalLink,
} from "lucide-react";
import { uploadProjectFile } from "@/lib/upload";

interface PhotoItem {
  id: string;
  title: string;
  album: string;
  location: string;
  drawingRef: string | null;
  imageUrl: string | null;
  accentColor: string;
  takenAt: string;
}

export function PhotosClient({
  initialPhotos,
  canCreate,
  canAdmin,
}: {
  initialPhotos: PhotoItem[];
  canCreate: boolean;
  canAdmin: boolean;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState<PhotoItem[]>(initialPhotos);
  const [albumFilter, setAlbumFilter] = useState<string>("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [album, setAlbum] = useState("أعمال الخرسانة");
  const [location, setLocation] = useState("");
  const [drawingRef, setDrawingRef] = useState("");
  const [takenAt, setTakenAt] = useState(new Date().toISOString().slice(0, 10));
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const albums = Array.from(new Set(photos.map((p) => p.album)));
  const filtered =
    albumFilter === "ALL" ? photos : photos.filter((p) => p.album === albumFilter);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!imageFile) {
      setError("يرجى اختيار ملف الصورة أولاً");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadProjectFile(imageFile);
      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          album,
          location,
          drawingRef: drawingRef || null,
          imageUrl: uploaded.url,
          takenAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر حفظ الصورة");
        return;
      }
      setPhotos((prev) => [data, ...prev]);
      setModalOpen(false);
      setTitle("");
      setLocation("");
      setDrawingRef("");
      setImageFile(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر رفع الصورة");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/photos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <Camera className="h-6 w-6 text-amber-600" />
            صور الموقع (Photos)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            صور مصنفة بالألبوم والتاريخ والموقع ومرتبطة بالمخططات.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#0B314A] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#09273b]"
          >
            <Plus className="h-4 w-4 text-[#F39200]" />
            رفع صورة موقع
          </button>
        )}
      </div>

      {albums.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAlbumFilter("ALL")}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              albumFilter === "ALL"
                ? "bg-[#0B314A] text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            الكل ({photos.length})
          </button>
          {albums.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlbumFilter(a)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                albumFilter === a
                  ? "bg-[#F39200] text-[#0B314A]"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          لا توجد صور موقع مرفوعة حتى الآن.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              {p.imageUrl ? (
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-2 right-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#0B314A] shadow">
                    {p.album}
                  </span>
                  <a
                    href={p.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="فتح الصورة بالحجم الكامل"
                    className="absolute bottom-2 left-2 rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ) : (
                <div
                  style={{
                    background: `linear-gradient(135deg, ${p.accentColor}22, ${p.accentColor}55)`,
                  }}
                  className="flex h-44 flex-col items-center justify-center gap-2 p-4 text-center"
                >
                  <Camera
                    style={{ color: p.accentColor }}
                    className="h-9 w-9 opacity-80"
                  />
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-800">
                    {p.album}
                  </span>
                </div>
              )}

              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">{p.title}</div>
                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="حذف الصورة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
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
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0B314A]">
                <Camera className="h-5 w-5 text-[#F39200]" />
                رفع صورة موقع جديدة
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  عنوان الصورة / الوصف
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="صب أعمدة الدور الثاني - قطاع ب"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    الألبوم / التصنيف
                  </label>
                  <input
                    required
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    placeholder="أعمال الخرسانة"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    تاريخ الالتقاط
                  </label>
                  <input
                    type="date"
                    value={takenAt}
                    onChange={(e) => setTakenAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    الموقع / الدور
                  </label>
                  <input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="الدور الثاني - محور C4"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    رقم اللوحة (اختياري)
                  </label>
                  <input
                    value={drawingRef}
                    onChange={(e) => setDrawingRef(e.target.value)}
                    placeholder="S-102"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ملف الصورة (JPG / PNG / WebP)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs font-bold text-slate-600 hover:border-[#F39200] hover:bg-amber-50/40">
                  <Upload className="h-4 w-4 text-[#F39200]" />
                  <span>{imageFile ? imageFile.name : "اختر صورة من جهازك..."}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B314A] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                >
                  {busy ? "جارٍ الرفع..." : "حفظ ورفع الصورة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
