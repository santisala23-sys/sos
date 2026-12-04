import {
  escapeHtml,
  sosmeEmailLayout,
  sosmeMuted,
  sosmeText,
  sosmeVerificationCode,
} from "@/lib/email/sosme-layout";

type VerificationEmailParams = {
  code: string;
  name?: string | null;
  ttlMinutes: number;
};

export function verificationEmail({
  code,
  name,
  ttlMinutes,
}: VerificationEmailParams): { subject: string; html: string; text: string } {
  const greeting = name?.trim() ? `Hola ${name.trim()},` : "Hola,";
  const subject = `Tu código de verificación SOSme: ${code}`;

  const html = sosmeEmailLayout({
    preheader: `Tu código es ${code}. Vence en ${ttlMinutes} minutos.`,
    eyebrow: "Verificá tu correo",
    bodyHtml: [
      sosmeText(escapeHtml(greeting)),
      sosmeText("Usá este código para confirmar tu dirección de email y empezar a usar SOSme."),
      sosmeVerificationCode(code),
      sosmeMuted(`El código vence en <strong>${ttlMinutes} minutos</strong>.`),
      sosmeMuted("Si no creaste una cuenta en SOSme, podés ignorar este mensaje."),
    ].join(""),
  });

  const text = `${greeting}\n\nTu código de verificación SOSme es: ${code}\nVence en ${ttlMinutes} minutos.\n\nSi no creaste una cuenta en SOSme, ignorá este mensaje.`;

  return { subject, html, text };
}