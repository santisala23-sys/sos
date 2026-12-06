import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { findActiveSellerById, type SellerRow } from "@/lib/db/queries-sellers";

export const SELLER_COOKIE = "sos_seller";
const SELLER_MAX_AGE = 60 * 60 * 24 * 365; // un año: no tiene que volver a pedir el link

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET no está configurada");
  return new TextEncoder().encode(secret);
}

/** Link personal: el token viaja en la URL y en la base queda solo su hash. */
export function newAccessToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashAccessToken(token) };
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSellerSessionToken(sellerId: string, tokenHash: string): Promise<string> {
  return new SignJWT({ sellerId, th: tokenHash.slice(0, 16) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SELLER_MAX_AGE}s`)
    .sign(getSecret());
}

export function sellerCookieOptions(token: string) {
  return {
    name: SELLER_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SELLER_MAX_AGE,
  };
}

/**
 * Vendedor de la sesión actual. Si SOSme generó un link nuevo o lo desactivó,
 * la sesión anterior deja de servir.
 */
export async function getSeller(): Promise<SellerRow | null> {
  const token = (await cookies()).get(SELLER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.sellerId !== "string" || typeof payload.th !== "string") return null;
    const seller = await findActiveSellerById(payload.sellerId);
    if (!seller || !seller.access_token_hash.startsWith(payload.th)) return null;
    return seller;
  } catch {
    return null;
  }
}
