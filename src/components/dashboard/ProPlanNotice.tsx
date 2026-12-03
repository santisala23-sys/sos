import type { QrProfile } from "@/types/database";
import { BASE_PROFILE_SHARES } from "@/lib/profile-access";
import { buildWhatsAppUrl } from "@/lib/utils/contact";

const SOON_MS = 30 * 24 * 60 * 60 * 1000;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

/** Aviso al tutor cuando el Pro venció o está por vencer. */
export function ProPlanNotice({
  profile,
  canRenew = true,
}: {
  profile: Pick<QrProfile, "beneficiary_name" | "profile_type" | "pro_active" | "pro_until">;
  canRenew?: boolean;
}) {
  const until = profile.pro_until;
  if (!until) return null;
  const expired = profile.pro_active === false;
  if (!expired && new Date(until).getTime() - Date.now() > SOON_MS) return null;
  const isPet = profile.profile_type === "pet";
  const href = buildWhatsAppUrl(
    `Hola SOSme, quiero renovar el Plan Pro de ${profile.beneficiary_name}`,
  );

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm leading-snug text-amber-950">
      <p className="font-bold">
        {expired ? "El Plan Pro venció" : "El Plan Pro vence"} el {formatDate(until)}
      </p>
      <p className="mt-1">
        {expired
          ? `El perfil de emergencia sigue funcionando, con hasta ${BASE_PROFILE_SHARES} tutores${isPet ? ". La libreta sanitaria está en pausa y tus datos se conservan" : ""}.`
          : `Si no lo renovás, quedan hasta ${BASE_PROFILE_SHARES} tutores${isPet ? " y la libreta sanitaria se pausa" : ""}.`}
      </p>
      {canRenew && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-2"
        >
          Renovar por WhatsApp
        </a>
      )}
    </div>
  );
}
