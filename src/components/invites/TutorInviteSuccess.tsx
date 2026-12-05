"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Mail, MessageCircle } from "lucide-react";
import type { QrProfile } from "@/types/database";
import { Button } from "@/components/ui/Button";
import type { TutorInviteDelivery } from "@/lib/invites/tutor-invite";

type TutorInviteSuccessProps = {
  profile?: QrProfile;
  invites: TutorInviteDelivery[];
  inviteError: string | null;
  onContinue: () => void;
};

export function TutorInviteSuccess({
  profile,
  invites,
  inviteError,
  onContinue,
}: TutorInviteSuccessProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copy(invite: TutorInviteDelivery) {
    await navigator.clipboard.writeText(invite.inviteUrl).then(
      () => setCopiedId(invite.id),
      () => setCopiedId(null),
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" aria-hidden />
        <h2 className="mt-3 text-xl font-black text-neutral-900">¡Perfil creado!</h2>
        {profile && (
          <p className="mt-1 text-sm text-neutral-600">
            El QR de <strong>{profile.beneficiary_name}</strong> ya está activo.
          </p>
        )}
      </div>

      {inviteError && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alert">
          {inviteError}
        </p>
      )}

      {invites.map((invite) => (
        <section key={invite.id} className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
          <h3 className="text-base font-black text-neutral-900">
            Falta invitar a {invite.name}
          </h3>
          <p className="mt-1 text-sm text-neutral-600">
            {invite.whatsappUrl
              ? "Mandale la invitación. El link sirve una sola vez y vence en 7 días."
              : "El link sirve una sola vez y vence en 7 días."}
          </p>

          {invite.emailStatus === "sent" && (
            <p className="mt-3 flex items-start gap-2 text-sm font-semibold text-green-800">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 break-words">Le mandamos el mail a {invite.email}.</span>
            </p>
          )}
          {invite.emailStatus === "failed" && (
            <p className="mt-3 text-sm font-semibold text-red-700" role="alert">
              No pudimos mandar el mail a {invite.email}. Copiá el link o reenvialo desde el panel.
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2">
            {invite.whatsappUrl && (
              <a
                href={invite.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-base font-bold text-white hover:bg-[#1ebe57]"
              >
                <MessageCircle className="h-5 w-5 shrink-0" aria-hidden />
                Enviar por WhatsApp
              </a>
            )}
            <Button type="button" variant="secondary" onClick={() => void copy(invite)} className="gap-2">
              <Copy className="h-4 w-4" aria-hidden />
              {copiedId === invite.id ? "Link copiado" : "Copiar link"}
            </Button>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Hasta que acepte, vas a ver «Invitación pendiente» en tu panel.
          </p>
        </section>
      ))}

      <Button type="button" size="lg" onClick={onContinue}>
        Ir a mi panel
      </Button>
    </div>
  );
}
