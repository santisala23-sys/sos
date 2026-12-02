function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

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

  return {
    subject: `${params.ownerLabel} te invitó a ser tutor en SOSme`,
    text: `${greeting}\n\n${intro}\n${detail}\n\nAceptá la invitación acá:\n${params.inviteUrl}\n\n${footer}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#171717">
  <p>${escapeHtml(greeting)}</p>
  <p><strong>${escapeHtml(intro)}</strong></p>
  <p>${escapeHtml(detail)}</p>
  <p style="margin:28px 0">
    <a href="${escapeHtml(params.inviteUrl)}" style="background:#7c3aed;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Aceptar invitación</a>
  </p>
  <p style="font-size:12px;color:#737373">${escapeHtml(footer)}</p>
</div>`,
  };
}
