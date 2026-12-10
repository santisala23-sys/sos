import type { AdminContentRequest } from "@/lib/db/queries-sellers";
import { uploadToDrive } from "@/lib/sellers/drive-upload";

export type Person = {
  id: string;
  name: string;
  active: boolean;
  team: boolean;
  last_seen_at: string | null;
  pending: number;
  waiting: number;
  published: number;
};

export type Video = {
  request: AdminContentRequest;
  item: AdminContentRequest["assignments"][number];
};

export async function call<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Algo salió mal");
  return data;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Algo salió mal");

/** Sube un archivo a un corte desde el admin. */
export async function uploadTake(
  sellerRequestId: string,
  stepId: string,
  file: File,
  fallbackMime: string,
  onProgress: (pct: number) => void,
) {
  const mime = file.type || fallbackMime;
  const base = `/api/admin/seller-requests/${sellerRequestId}/subida`;
  try {
    const { uploadUrl } = await call<{ uploadUrl: string }>(`${base}/iniciar`, "POST", { stepId, mime, size: file.size });
    const fileId = await uploadToDrive(uploadUrl, file, mime, onProgress);
    await call(`${base}/terminar`, "POST", { stepId, fileId });
  } catch (error) {
    if (errorText(error) === "upload") throw new Error("No se pudo subir a Drive. Probá de nuevo.");
    throw error;
  }
}
