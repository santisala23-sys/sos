import {
  escapeHtml,
  sosmeBulletList,
  sosmeEmailLayout,
  sosmeLead,
  sosmeMuted,
  sosmeText,
} from "@/lib/email/sosme-layout";

export function tutorInviteEmail(params: {
  inviteeName: string | null;
  ownerLabel: string;
  profileName: string;
  inviteUrl: string;
  expiresAt: string;
}): { subject: string; html: string; text: string } {
  const greeting = params.inviteeName ? `Hola ${params.inviteeName},` : "Hola,";
  const expiry = new Date(params.expiresAt).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
  });
  const intro = `${params.ownerLabel} te invitó a ser tutor de ${params.profileName} en SOSme.`;
  const detail =
    "Si aceptás, vas a recibir un aviso cuando alguien escanee su QR y vas a poder ver el perfil.";
  const footer = `El link sirve una sola vez y vence el ${expiry}. Si no esperabas este mail, ignoralo.`;

  const html = sosmeEmailLayout({
    preheader: intro,
    eyebrow: "Invitación de tutor",
    bodyHtml: [
      sosmeLead(escapeHtml(greeting)),
      sosmeText(`<strong>${escapeHtml(intro)}</strong>`),
      sosmeBulletList([detail]),
      sosmeMuted(escapeHtml(footer)),
    ].join(""),
    cta: { href: params.inviteUrl, label: "Aceptar invitación" },
  });

  return {
    subject: `${params.ownerLabel} te invitó a ser tutor en SOSme`,
    text: `${greeting}\n\n${intro}\n${detail}\n\nAceptá la invitación acá:\n${params.inviteUrl}\n\n${footer}`,
    html,
  };
}