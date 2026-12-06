import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getSessionVersion, isSessionCurrent } from "@/lib/auth/session-version";

export const SESSION_COOKIE = "sos_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 días

export type SessionPayload = {
  userId: string;
  email: string;
  /**
   * Whether the account's email has been verified.
   * `undefined` (legacy tokens) is treated as verified for backwards compatibility.
   */
  emailVerified?: boolean;
  /** Versión de la cuenta al entrar; si cambió (contraseña nueva, baja), el token ya no vale. */
  sv?: number;
};

/** A session counts as verified unless the token explicitly says otherwise. */
export function isSessionVerified(
  session: Pick<SessionPayload, "emailVerified"> | null | undefined,
): boolean {
  return session ? session.emailVerified !== false : false;
}

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET no está configurada");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  const sv = payload.sv ?? (await getSessionVersion(payload.userId));
  return new SignJWT({ ...payload, sv })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.userId || !payload.email) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      emailVerified:
        typeof payload.emailVerified === "boolean"
          ? payload.emailVerified
          : undefined,
      sv: typeof payload.sv === "number" ? payload.sv : 0,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  return (await isSessionCurrent(session.userId, session.sv ?? 0)) ? session : null;
}

export function sessionCookieOptions(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export function clearSessionCookieOptions() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}
