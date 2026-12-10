import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createSeller, listSellers } from "@/lib/db/queries-sellers";
import { couponFromName, isValidCoupon } from "@/lib/sellers/coupon";
import { newAccessToken } from "@/lib/sellers/session";
import { getAppUrl } from "@/lib/utils/app-url";

function accessLink(token: string): string {
  return `${getAppUrl()}/v/${token}`;
}

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  const sellers = await listSellers();
  return NextResponse.json({
    sellers: sellers.map(({ access_token_hash: _hash, ...seller }) => seller),
  });
});

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const body = (await request.json().catch(() => null)) as { name?: unknown; coupon?: unknown; team?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 60) {
    return NextResponse.json({ error: "Escribí el nombre del vendedor (hasta 60 letras)" }, { status: 400 });
  }
  const coupon =
    typeof body?.coupon === "string" && body.coupon.trim()
      ? body.coupon.trim().toUpperCase()
      : couponFromName(name);
  if (!isValidCoupon(coupon)) {
    return NextResponse.json({ error: "El cupón son 3 a 20 letras o números, sin espacios" }, { status: 400 });
  }

  const { token, hash } = newAccessToken();
  try {
    const seller = await createSeller({ name, couponCode: coupon, tokenHash: hash, team: body?.team === true });
    const { access_token_hash: _hash, ...safe } = seller;
    return NextResponse.json({ seller: safe, link: accessLink(token) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: `El cupón ${coupon} ya existe. Elegí otro.` }, { status: 409 });
    }
    throw error;
  }
});
