import { isVoiceStep } from "@/lib/sellers/scripts";

export const MAX_VIDEO_BYTES = 800 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 40 * 1024 * 1024;

/** Qué se puede subir a un corte. Devuelve el error para mostrar, o null si está bien. */
export function uploadProblem(
  kind: "video" | "foto",
  mime: string,
  size: number,
  stepTitle = "",
): { error: string; status: number } | null {
  if (isVoiceStep(stepTitle)) {
    if (!mime.startsWith("audio/") && !mime.startsWith("video/")) {
      return { error: "Tiene que ser un audio", status: 400 };
    }
  } else if (!mime.startsWith(kind === "video" ? "video/" : "image/")) {
    return { error: kind === "video" ? "Tiene que ser un video" : "Tiene que ser una foto", status: 400 };
  }
  if (size > (kind === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
    return { error: "El archivo es muy pesado. Probá con uno más corto.", status: 413 };
  }
  return null;
}
