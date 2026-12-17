export interface UploadedFileMeta {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
}

export async function uploadProjectFile(file: File): Promise<UploadedFileMeta> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/files", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "تعذر رفع الملف");
  }
  return data as UploadedFileMeta;
}
