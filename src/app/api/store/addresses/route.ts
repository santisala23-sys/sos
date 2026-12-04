import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { searchAddresses } from "@/lib/store/address-search";

/** Es un POST para que la dirección que escribe el comprador no quede en la URL ni en los registros. */
export const POST = withApi({ rateLimit: "api", rateLimitSuffix: "direcciones" }, async (request) => {
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const text = typeof body.q === "string" ? body.q.trim() : "";
  const zone = body.zone === "resto" ? "resto" : "caba";
  if (text.length > 220) return NextResponse.json({ error: "La dirección es demasiado larga" }, { status: 400 });

  // Si el servicio de direcciones falla, la compra sigue escribiendo la dirección a mano.
  const suggestions = await searchAddresses(text, zone).catch(() => []);
  return NextResponse.json({ suggestions });
});
