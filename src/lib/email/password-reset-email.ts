import {
  escapeHtml,
  sosmeEmailLayout,
  sosmeLinkFallback,
  sosmeMuted,
  sosmeText,
} from "@/lib/email/sosme-layout";

type PasswordResetEmailParams = {
  resetUrl: string;
  name?: string | null;
  ttlMinutes: number;
};

export function passwordResetEmail({
  resetUrl,
  name,
  ttlMinutes,
}: PasswordResetEmailParams): { subject: string; html: string; text: string } {
  const greeting = name?.trim() ? `Hola ${name.trim()},` : "Hola,";
  const subject = "Restablecé tu contraseña de SOSme";

  const html = sosmeEmailLayout({
    preheader: "Pedido para restablecer tu contraseña de SOSme.",
    eyebrow: "Recuperación de acceso",
    bodyHtml: [
      sosmeText(escapeHtml(greeting)),
      sosmeText("Recibimos un pedido para restablecer la contraseña de tu cuenta. Tocá el botón para elegir una nueva."),
      sosmeMuted(`El enlace vence en <strong>${ttlMinutes} minutos</strong>.`),
      sosmeLinkFallback(resetUrl),
      sosmeMuted("Si no pediste restablecer tu contraseña, podés ignorar este mensaje."),
    ].join(""),
    cta: { href: resetUrl, label: "Restablecer contraseña" },
  });

  const text = `${greeting}\n\nRestablecé tu contraseña de SOSme:\n${resetUrl}\n\nEl enlace vence en ${ttlMinutes} minutos.\n\nSi no pediste esto, ignorá este mensaje.`;

  return { subject, html, text };
}