import { NextResponse } from "next/server";
import { findActiveSellerByTokenHash, touchSeller } from "@/lib/db/queries-sellers";
import {
  createSellerSessionToken,
  hashAccessToken,
  sellerCookieOptions,
} from "@/lib/sellers/session";

/** Link personal del vendedor: lo deja adentro y lo lleva a su panel. */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const seller =
    token.length >= 20 && token.length <= 80
      ? await findActiveSellerByTokenHash(hashAccessToken(token))
      : null;
  if (!seller) return NextResponse.redirect(new URL("/vendedor/sin-acceso", request.url));

  await touchSeller(seller.id);
  const session = await createSellerSessionToken(seller.id, seller.access_token_hash);
  const response = NextResponse.redirect(new URL("/vendedor", request.url));
  response.cookies.set(sellerCookieOptions(session));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
