"use client";

import { useState } from "react";
import Link from "next/link";
import { ClipboardList, ExternalLink, History, Share2, Trash2 } from "lucide-react";
import type { QrProfile } from "@/types/database";
import { PublicQrButton } from "@/components/dashboard/PublicQrButton";
import { Button } from "@/components/ui/Button";
import { getTutorPublicPreviewUrl } from "@/lib/utils/slug";

const linkClass =
  "flex min-h-12 w-full items-center gap-3 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-bold text-neutral-900 transition-colors hover:bg-neutral-50";

/** Todo lo que se puede hacer con un perfil, además de editar sus datos. */
export function ProfileTools({
  profile,
  isOwner,
  canHealthBook,
}: {
  profile: QrProfile;
  isOwner: boolean;
  canHealthBook: boolean;
}) {
  return (
    <nav aria-label="Acciones del perfil" className="grid gap-2 sm:grid-cols-2">
      <PublicQrButton slug={profile.slug} beneficiaryName={profile.beneficiary_name} className="min-h-12 w-full !justify-start !gap-3 !rounded-xl !bg-white !text-sm !font-bold" />
      <a href={getTutorPublicPreviewUrl(profile.id)} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
        Ver perfil público
      </a>
      {isOwner && (
        <Link href={`/dashboard/perfiles/${profile.id}/compartir`} className={linkClass}>
          <Share2 className="h-4 w-4 shrink-0" aria-hidden />
          Compartir y gestionar accesos
        </Link>
      )}
      {profile.profile_type === "pet" && canHealthBook && (
        <Link href={`/dashboard/perfiles/${profile.id}/libreta`} className={linkClass}>
          <ClipboardList className="h-4 w-4 shrink-0" aria-hidden />
          Libreta sanitaria
        </Link>
      )}
      {profile.profile_type === "object" && (
        <Link href={`/dashboard/perfiles/${profile.id}`} className={linkClass}>
          <History className="h-4 w-4 shrink-0" aria-hidden />
          Ubicaciones guardadas
        </Link>
      )}
    </nav>
  );
}

export function DeleteProfile({
  profile,
  onDeleted,
}: {
  profile: QrProfile;
  onDeleted: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isPet = profile.profile_type === "pet";
  const noun = isPet ? "mascota" : "perfil";

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/qr-profiles/${profile.id}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted();
        return;
      }
      setError("No pudimos eliminarlo. Probá de nuevo.");
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    }
    setDeleting(false);
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mx-auto flex min-h-11 items-center gap-2 text-sm font-semibold text-red-700"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        Eliminar {noun}
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-label="Confirmar eliminación" className="rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="font-bold text-red-950">
        ¿Eliminar {isPet ? "esta mascota" : "este perfil"}?
      </p>
      <p className="mt-1 text-sm text-red-900">
        Se eliminará <strong>{profile.beneficiary_name}</strong>
        {isPet ? ", su QR y la libreta sanitaria" : " y su QR dejará de funcionar"}. Esta acción no se puede deshacer.
      </p>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-800">{error}</p>}
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={() => setConfirming(false)} disabled={deleting} className="min-h-12">
          Cancelar
        </Button>
        <Button type="button" variant="danger" onClick={() => void handleDelete()} disabled={deleting} className="min-h-12">
          {deleting ? "Eliminando..." : `Sí, eliminar ${noun}`}
        </Button>
      </div>
    </div>
  );
}
