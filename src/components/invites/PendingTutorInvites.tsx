"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, Copy, MessageCircle, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { TutorInviteDelivery } from "@/lib/invites/tutor-invite";
import { cn } from "@/lib/utils/cn";

type PendingInvite = TutorInviteDelivery & {
  profileId: string;
  profileName: string;
  isSecondaryContact: boolean;
  expiresAt: string;
  expired: boolean;
};

type PendingTutorInvitesProps = {
  /** Sin perfil, muestra las de todos los perfiles propios. */
  profileId?: string;
  /** Cambiarlo vuelve a cargar la lista. */
  refreshKey?: string | number | null;
  /** Cantidad de invitaciones vigentes (ocupan lugar de tutor). */
  onActiveCount?: (count: number) => void;
  onChanged?: () => void;
  /** Renderiza cada invitación como <li> para listas unificadas de co-tutores. */
  asListItems?: boolean;
};

export function PendingTutorInvites({
  profileId,
  refreshKey,
  onActiveCount,
  onChanged,
  asListItems = false,
}: PendingTutorInvitesProps) {
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";
    const res = await fetch(`/api/profile-share-invites/pending${query}`).catch(() => null);
    if (!res?.ok) return;
    const data = (await res.json()) as { invites: PendingInvite[] };
    setInvites(data.invites);
    onActiveCount?.(data.invites.filter((invite) => !invite.expired).length);
  }, [profileId, onActiveCount]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, refreshKey]);

  async function resend(invite: PendingInvite) {
    setBusyId(invite.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/qr-profiles/${invite.profileId}/shares/invites/${invite.id}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ tone: "error", text: data.error ?? "No se pudo reenviar" });
        return;
      }
      const next = data.invite as TutorInviteDelivery;
      setNotice(
        next.emailStatus === "failed"
          ? { tone: "error", text: "Generamos un link nuevo, pero el mail no salió. Copialo y mandalo vos." }
          : {
              tone: "ok",
              text:
                next.emailStatus === "sent"
                  ? `Reenviamos el mail a ${next.email}.`
                  : "Link nuevo listo. Mandalo por WhatsApp o copialo.",
            },
      );
      await load();
      onChanged?.();
    } catch {
      setNotice({ tone: "error", text: "Error de conexión" });
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(invite: PendingInvite, removeContact: boolean) {
    setBusyId(invite.id);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/qr-profiles/${invite.profileId}/shares/invites/${invite.id}${removeContact ? "?removeContact=1" : ""}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ tone: "error", text: data.error ?? "No se pudo cancelar" });
        return;
      }
      setCancellingId(null);
      setNotice({ tone: "ok", text: "Invitación cancelada." });
      await load();
      onChanged?.();
    } catch {
      setNotice({ tone: "error", text: "Error de conexión" });
    } finally {
      setBusyId(null);
    }
  }

  async function copy(invite: PendingInvite) {
    await navigator.clipboard.writeText(invite.inviteUrl).then(
      () => setNotice({ tone: "ok", text: "Link copiado." }),
      () => setNotice({ tone: "error", text: "No se pudo copiar el link" }),
    );
  }

  if (invites.length === 0 && !notice) return null;

  const Item = asListItems ? "li" : "article";

  const inviteCards = invites.map((invite) => {
        const busy = busyId === invite.id;
        const hasPublicContact = invite.isSecondaryContact && Boolean(invite.phone);
        return (
          <Item key={invite.id} className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <p
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
                invite.expired ? "bg-neutral-200 text-neutral-700" : "bg-amber-200 text-amber-950",
              )}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {invite.expired ? "Invitación vencida" : "Invitación pendiente"}
            </p>
            <p className="mt-2 break-words text-base font-bold text-neutral-900">
              {invite.name ?? "Link de invitación"}
              {!profileId && (
                <span className="font-medium text-neutral-600"> · tutor de {invite.profileName}</span>
              )}
            </p>
            <p className="break-words text-sm text-neutral-600">
              {[invite.phone, invite.email].filter(Boolean).join(" · ")}
            </p>
            {!invite.expired && (
              <p className="text-xs text-neutral-500">
                Vence el {new Date(invite.expiresAt).toLocaleDateString("es-AR")}
              </p>
            )}

            {cancellingId === invite.id ? (
              <div className="mt-3 flex flex-col gap-2">
                <p className="text-sm font-semibold text-neutral-900">
                  {hasPublicContact
                    ? "¿Querés sacarlo también como contacto del perfil público?"
                    : "¿Cancelar esta invitación?"}
                </p>
                {hasPublicContact ? (
                  <>
                    <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => void cancel(invite, true)}>
                      Cancelar y quitar el contacto
                    </Button>
                    <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => void cancel(invite, false)}>
                      Cancelar y dejarlo como contacto
                    </Button>
                  </>
                ) : (
                  <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => void cancel(invite, false)}>
                    Sí, cancelar
                  </Button>
                )}
                <Button type="button" size="sm" variant="ghost" onClick={() => setCancellingId(null)}>
                  Volver
                </Button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {!invite.expired && invite.whatsappUrl && (
                  <a
                    href={invite.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#1ebe57]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden />
                    Enviar por WhatsApp
                  </a>
                )}
                {!invite.expired && (
                  <Button type="button" size="sm" variant="secondary" className="gap-1.5" onClick={() => void copy(invite)}>
                    <Copy className="h-4 w-4" aria-hidden />
                    Copiar link
                  </Button>
                )}
                <Button type="button" size="sm" variant="secondary" className="gap-1.5" disabled={busy} onClick={() => void resend(invite)}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Reenviar
                </Button>
                <Button type="button" size="sm" variant="ghost" className="gap-1.5 text-red-700" onClick={() => setCancellingId(invite.id)}>
                  <X className="h-4 w-4" aria-hidden />
                  Cancelar
                </Button>
              </div>
            )}
          </Item>
        );
  });

  if (asListItems) {
    return (
      <>
        {inviteCards}
        {notice && (
          <li className="list-none">
            <p
              role="status"
              className={cn(
                "rounded-xl px-4 py-3 text-sm font-medium",
                notice.tone === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800",
              )}
            >
              {notice.text}
            </p>
          </li>
        )}
      </>
    );
  }

  return (
    <section className="min-w-0 space-y-3" aria-label="Invitaciones a tutores">
      {inviteCards}
      {notice && (
        <p
          role="status"
          className={cn(
            "rounded-xl px-4 py-3 text-sm font-medium",
            notice.tone === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800",
          )}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}
