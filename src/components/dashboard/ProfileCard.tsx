"use client";

import { useState } from "react";
import Link from "next/link";
import { ClipboardList, ExternalLink, Eye, MapPin, Pencil, UserPlus } from "lucide-react";
import type {
  ProfilePendingInviteSummary,
  ProfileShare,
  ProfileShareWithUser,
  QrProfile,
} from "@/types/database";
import {
  formatCotutorLabel,
  formatCotutorStatus,
} from "@/lib/dashboard/cotutor-display";
import { getProfileCardTheme } from "@/lib/dashboard/profile-card-theme";
import { getTutorPublicPreviewUrl } from "@/lib/utils/slug";
import {
  geolocationErrorMessage,
  requestGeolocation,
} from "@/lib/utils/geolocation";
import { cn } from "@/lib/utils/cn";
import { isHealthBookPaused } from "@/lib/profile-access";
import { ProPlanNotice } from "@/components/dashboard/ProPlanNotice";

type ProfileCardProps = {
  profile: QrProfile;
  onRefresh: () => void;
  variant?: "owner" | "shared";
  share?: ProfileShare;
  shares?: ProfileShareWithUser[];
  pendingInvites?: ProfilePendingInviteSummary[];
  ownerName?: string | null;
  ownerEmail?: string;
};

type SaveLocationPhase = "idle" | "loading" | "success" | "error";

const buttonClass =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 px-4 text-center text-sm font-bold transition-colors disabled:opacity-60";

function formatOwnerLabel(ownerName: string | null | undefined, ownerEmail?: string): string {
  const name = ownerName?.trim();
  if (name) return `Compartido por ${name}`;
  if (ownerEmail) return `Compartido por ${ownerEmail.split("@")[0]}`;
  return "Compartido con vos";
}

export function ProfileCard({
  profile,
  onRefresh,
  variant = "owner",
  share,
  shares,
  pendingInvites,
  ownerName,
  ownerEmail,
}: ProfileCardProps) {
  const [savePhase, setSavePhase] = useState<SaveLocationPhase>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const isOwner = variant === "owner";
  const permissions = share ?? null;
  const canView = isOwner || Boolean(permissions?.can_view_profile || permissions?.can_edit_profile);
  const canEdit = isOwner || Boolean(permissions?.can_edit_profile);
  const canHealthBook =
    isOwner || Boolean(permissions?.can_view_health_book || permissions?.can_edit_profile);
  const canSaveLoc = isOwner || Boolean(permissions?.can_save_location);

  const theme = getProfileCardTheme(profile.profile_type);
  const TypeIcon = theme.icon;
  const isPet = profile.profile_type === "pet";
  const isObject = profile.profile_type === "object";
  const editHref = `/dashboard/perfiles/${profile.id}/editar?from=${encodeURIComponent("/dashboard")}`;
  const compartirHref = `/dashboard/perfiles/${profile.id}/compartir`;
  const cotutores = shares ?? [];
  const pendientes = (pendingInvites ?? []).filter((invite) => !invite.expired);
  const hasCotutores = isOwner && (cotutores.length > 0 || pendientes.length > 0);

  async function handleSaveLocation() {
    if (!isObject || savePhase === "loading") return;

    setSavePhase("loading");
    setSaveError(null);

    const result = await requestGeolocation();
    if (!result.ok) {
      setSaveError(geolocationErrorMessage(result.reason));
      setSavePhase("error");
      return;
    }

    try {
      const res = await fetch(`/api/qr-profiles/${profile.id}/saved-locations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: result.latitude,
          longitude: result.longitude,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setSaveError(
          data.error ??
            "No pudimos guardar la ubicación. Intentá de nuevo en unos segundos.",
        );
        setSavePhase("error");
        return;
      }

      setSavePhase("success");
      onRefresh();
      window.setTimeout(() => {
        setSavePhase("idle");
        setSaveError(null);
      }, 3500);
    } catch {
      setSaveError(
        "No pudimos guardar la ubicación. Intentá de nuevo en unos segundos.",
      );
      setSavePhase("error");
    }
  }

  return (
    <article
      className={cn("flex flex-col overflow-hidden rounded-[1.35rem] border bg-white shadow-lg", theme.card)}
    >
      <div className={cn("h-1.5", theme.topBar)} />

      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-4">
          {profile.avatar_b64 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`data:${profile.avatar_mime ?? "image/jpeg"};base64,${profile.avatar_b64}`}
              alt=""
              className={cn("h-20 w-20 shrink-0 rounded-2xl object-cover shadow-md ring-4", theme.avatarRing)}
            />
          ) : (
            <div className={cn("flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl", theme.avatarFallback)}>
              <TypeIcon className="h-9 w-9" aria-hidden />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className={cn("text-[11px] font-bold uppercase tracking-[0.14em]", theme.contactLabel)}>
              {theme.label}
            </p>
            <h3 className="mt-0.5 break-words text-xl font-black leading-tight tracking-tight text-neutral-900 sm:text-2xl">
              {profile.beneficiary_name}
            </h3>
            {isOwner && profile.profile_type === "person" && profile.holder_relation && (
              <p className="mt-1 text-xs font-semibold text-violet-800">
                {profile.holder_relation === "self" ? "Tu perfil" : "Sos su tutor"}
              </p>
            )}
            {!isOwner && (
              <p className="mt-1 break-words text-xs font-semibold text-sky-800">
                {formatOwnerLabel(ownerName, ownerEmail)}
                {share?.expires_at && ` · vence ${new Date(share.expires_at).toLocaleDateString("es-AR")}`}
              </p>
            )}
            {!profile.is_active && (
              <span className="mt-1 inline-block rounded-full bg-neutral-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-600">
                Inactivo
              </span>
            )}
          </div>
        </div>

        {hasCotutores && (
          <div className="rounded-xl border border-violet-100 bg-violet-50/60 px-3 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet-800">
              Co-tutores
            </p>
            <ul className="mt-2 space-y-2">
              {cotutores.map((entry) => (
                <li key={entry.id} className="text-sm leading-snug text-neutral-800">
                  <span className="font-bold">{formatCotutorLabel(entry)}</span>
                  <span className="block text-xs text-neutral-600">
                    {formatCotutorStatus(entry)}
                  </span>
                </li>
              ))}
              {pendientes.map((invite) => (
                <li key={invite.id} className="text-sm leading-snug text-neutral-800">
                  <span className="font-bold">
                    {invite.invitee_name?.trim() || "Invitación pendiente"}
                  </span>
                  <span className="block text-xs text-amber-800">
                    Pendiente · vence{" "}
                    {new Date(invite.invite_expires_at).toLocaleDateString("es-AR")}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href={compartirHref}
              className="mt-2 inline-block text-xs font-bold text-violet-700 underline underline-offset-2"
            >
              Gestionar co-tutores
            </Link>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2">
          {isOwner && <ProPlanNotice profile={profile} />}

          {canEdit ? (
            <Link href={editHref} className={cn(buttonClass, theme.pillSecondary)}>
              <Pencil className="h-4 w-4 shrink-0" aria-hidden />
              Editar perfil de emergencia
            </Link>
          ) : canView ? (
            isPet ? (
              <a
                href={getTutorPublicPreviewUrl(profile.id)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonClass, theme.pillSecondary)}
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                Ver perfil de emergencia
              </a>
            ) : (
              <Link href={`/dashboard/perfiles/${profile.id}`} className={cn(buttonClass, theme.pillSecondary)}>
                <Eye className="h-4 w-4 shrink-0" aria-hidden />
                Ver perfil de emergencia
              </Link>
            )
          ) : null}

          {isOwner && (
            <Link href={compartirHref} className={cn(buttonClass, theme.pillPrimary)}>
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden />
              {hasCotutores ? "Co-tutores" : "Agregar co-tutor"}
            </Link>
          )}

          {isPet && canHealthBook && (
            <Link href={`/dashboard/perfiles/${profile.id}/libreta`} className={cn(buttonClass, theme.pillPrimary)}>
              <ClipboardList className="h-4 w-4 shrink-0" aria-hidden />
              {isHealthBookPaused(profile) ? "Libreta sanitaria en pausa" : "Abrir libreta sanitaria"}
            </Link>
          )}

          {isObject && canSaveLoc && (
            <button
              type="button"
              onClick={() => void handleSaveLocation()}
              disabled={savePhase === "loading"}
              className={cn(
                buttonClass,
                savePhase === "success" ? "border-emerald-300 bg-emerald-50 text-emerald-900" : theme.pillPrimary,
              )}
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden />
              {savePhase === "loading"
                ? "Guardando..."
                : savePhase === "success"
                  ? "Ubicación guardada"
                  : "Guardar ubicación"}
            </button>
          )}

          {!canView && !canEdit && !(isPet && canHealthBook) && !(isObject && canSaveLoc) && (
            <p className="text-sm leading-snug text-neutral-500">
              Solo alertas: recibís un aviso cuando escanean su QR.
            </p>
          )}

          {saveError && (
            <p className="text-xs text-red-600" role="alert">
              {saveError}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
