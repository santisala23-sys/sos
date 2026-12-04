import { escapeHtml, sosmeEmailLayout, sosmeMuted, sosmeText } from "@/lib/email/sosme-layout";

type GoogleLoginHintEmailParams = {
  name?: string | null;
};

export function googleLoginHintEmail({
  name,
}: GoogleLoginHintEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const greeting = name?.trim() ? `Hola ${name.trim()},` : "Hola,";
  const subject = "Tu cuenta SOSme usa Google";

  const html = sosmeEmailLayout({
    preheader: "Iniciá sesión con Google en SOSme.",
    eyebrow: "Inicio de sesión",
    bodyHtml: [
      sosmeText(escapeHtml(greeting)),
      sosmeText(
        "Recibimos un pedido para restablecer contraseña, pero esta cuenta se creó con <strong>Google</strong>. Para ingresar, usá el botón <strong>Iniciar sesión con Google</strong> en la pantalla de login.",
      ),
      sosmeMuted("No necesitás contraseña para esta cuenta."),
    ].join(""),
  });

  const text = `${greeting}\n\nTu cuenta SOSme usa Google. Iniciá sesión con el botón de Google en /login.`;

  return { subject, html, text };
}