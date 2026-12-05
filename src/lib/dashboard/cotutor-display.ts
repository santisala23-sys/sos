import type { ProfileShareWithUser } from "@/types/database";

export function formatCotutorLabel(
  share: Pick<ProfileShareWithUser, "display_name" | "shared_with_name" | "shared_with_email">,
): string {
  return (
    share.display_name?.trim() ||
    share.shared_with_name?.trim() ||
    share.shared_with_email.split("@")[0] ||
    share.shared_with_email
  );
}

export function formatCotutorStatus(share: {
  paused?: boolean;
  expires_at: string | null;
}): string {
  if (share.paused) return "En pausa (Plan Pro)";
  if (share.expires_at) {
    return `Activo · vence ${new Date(share.expires_at).toLocaleDateString("es-AR")}`;
  }
  return "Activo · acceso permanente";
}