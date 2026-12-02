/**
 * Links de invitación que se abrieron en este navegador. Sirven para ofrecerlos
 * en el panel si la persona se registra o entra sin volver a abrir el link.
 */
export const REMEMBERED_INVITES_COOKIE = "sos_invites";

const MAX_REMEMBERED = 5;
const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;

export function parseRememberedInvites(value: string | undefined): string[] {
  return (value ?? "").split(".").filter((token) => TOKEN_RE.test(token));
}

export function rememberInviteCookie(current: string | undefined, token: string) {
  const tokens = [token, ...parseRememberedInvites(current).filter((t) => t !== token)];
  return {
    name: REMEMBERED_INVITES_COOKIE,
    value: tokens.slice(0, MAX_REMEMBERED).join("."),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  };
}
