import type { ProfileSharePermissionsInput } from "@/lib/profile-access";
import type { ProfileType } from "@/types/database";
import { PROFILE_TYPES } from "@/lib/profile-types";
import {
  escapeHtml,
  sosmeBulletList,
  sosmeEmailLayout,
  sosmeHighlightPanel,
  sosmeInfoCard,
  sosmeMuted,
  sosmeText,
} from "@/lib/email/sosme-layout";

export type ProfileShareEmailParams = {
  recipientName?: string | null;
  ownerName?: string | null;
  ownerEmail: string;
  profileName: string;
  profileType: ProfileType;
  permissions: ProfileSharePermissionsInput;
  expiresAt: string | null;
  dashboardUrl: string;
  isUpdate?: boolean;
};

const PERMISSION_LABELS: {
  key: keyof ProfileSharePermissionsInput;
  label: string;
}[] = [
  { key: "can_receive_alerts", label: "Recibir alertas push" },
  { key: "can_view_profile", label: "Ver perfil" },
  { key: "can_edit_profile", label: "Editar perfil" },
  { key: "can_view_health_book", label: "Ver libreta sanitaria" },
  { key: "can_save_location", label: "Guardar ubicación" },
];

export function formatSharePermissionsList(
  permissions: ProfileSharePermissionsInput,
): string[] {
  return PERMISSION_LABELS.filter(({ key }) => permissions[key]).map(
    ({ label }) => label,
  );
}

export function formatShareExpiryLabel(expiresAt: string | null): string {
  if (!expiresAt) return "Acceso permanente (sin fecha de vencimiento)";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "Sin fecha de vencimiento";
  return `Hasta el ${date.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;
}

function formatOwnerLabel(name: string | null | undefined, email: string): string {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;
  return email.split("@")[0] ?? email;
}

export function profileShareEmail(
  params: ProfileShareEmailParams,
): { subject: string; html: string; text: string } {
  const greeting = params.recipientName?.trim()
    ? `Hola ${params.recipientName.trim()},`
    : "Hola,";
  const ownerLabel = formatOwnerLabel(params.ownerName, params.ownerEmail);
  const profileTypeLabel =
    PROFILE_TYPES.find((item) => item.value === params.profileType)?.label ??
    "Perfil";
  const permissionLines = formatSharePermissionsList(params.permissions);
  const expiryLabel = formatShareExpiryLabel(params.expiresAt);
  const isUpdate = params.isUpdate ?? false;

  const subject = isUpdate
    ? `${ownerLabel} actualizó tu acceso a un perfil SOSme`
    : `${ownerLabel} te agregó como co-tutor en SOSme`;

  const intro = isUpdate
    ? `<strong>${escapeHtml(ownerLabel)}</strong> actualizó los permisos que tenés sobre este perfil compartido:`
    : `<strong>${escapeHtml(ownerLabel)}</strong> te compartió acceso al perfil de <strong>${escapeHtml(params.profileName)}</strong> en SOSme.`;

  const alertNote = params.permissions.can_receive_alerts
    ? " Si tenés notificaciones activadas, también recibirás alertas cuando escaneen el QR, compartan la ubicación exacta, haya un SOS o un mensaje."
    : "";

  const html = sosmeEmailLayout({
    preheader: isUpdate ? "Actualizaron tu acceso a un perfil SOSme." : "Te agregaron como co-tutor en SOSme.",
    eyebrow: isUpdate ? "Acceso actualizado" : "Perfil compartido",
    bodyHtml: [
      sosmeText(escapeHtml(greeting)),
      sosmeText(intro),
      sosmeInfoCard("Perfil", params.profileName, profileTypeLabel),
      sosmeText("<strong>Permisos habilitados</strong>"),
      sosmeBulletList(permissionLines),
      sosmeHighlightPanel("Vigencia", expiryLabel),
      sosmeMuted(
        `En tu panel vas a encontrar este perfil en la sección <strong>Compartidos conmigo</strong>.${alertNote}`,
      ),
    ].join(""),
    cta: { href: params.dashboardUrl, label: "Ir a Compartidos conmigo" },
  });

  const permissionsText = permissionLines.map((line) => `- ${line}`).join("\n");

  const text = `${greeting}

${isUpdate ? `${ownerLabel} actualizó tu acceso al perfil "${params.profileName}" (${profileTypeLabel}).` : `${ownerLabel} te agregó como co-tutor del perfil "${params.profileName}" (${profileTypeLabel}).`}

Permisos habilitados:
${permissionsText}

Vigencia: ${expiryLabel}

Entrá a tu panel: ${params.dashboardUrl}
Sección: Compartidos conmigo`;

  return { subject, html, text };
}