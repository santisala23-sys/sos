import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { OrderError, getStoreSettings, saveStoreSettings } from "@/lib/db/queries-orders";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  return NextResponse.json({ settings: await getStoreSettings() });
});

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export const PUT = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON inválido" }, { status: 400 });

  const transferAlias = text(body.transfer_alias);
  const transferCbu = text(body.transfer_cbu).replace(/\s/g, "");
  const transferHolder = text(body.transfer_holder);
  const discountPercent = Number(body.transfer_discount_percent);
  const token = text(body.mp_access_token);

  if (transferAlias && !/^[A-Za-z0-9.-]{6,20}$/.test(transferAlias)) {
    return NextResponse.json({ error: "El alias tiene que tener entre 6 y 20 letras, números, puntos o guiones" }, { status: 400 });
  }
  if (transferCbu && !/^\d{22}$/.test(transferCbu)) {
    return NextResponse.json({ error: "El CBU/CVU tiene 22 números" }, { status: 400 });
  }
  if (transferHolder.length > 120) {
    return NextResponse.json({ error: "El titular es demasiado largo" }, { status: 400 });
  }
  if (!Number.isInteger(discountPercent) || discountPercent < 0 || discountPercent > 50) {
    return NextResponse.json({ error: "El descuento tiene que ser un número entero entre 0 y 50" }, { status: 400 });
  }
  if (token && !/^[A-Za-z0-9_-]{20,300}$/.test(token)) {
    return NextResponse.json({ error: "Ese Access Token no tiene el formato esperado" }, { status: 400 });
  }

  try {
    const settings = await saveStoreSettings({
      transferAlias,
      transferCbu,
      transferHolder,
      discountPercent,
      mpEnabled: body.mp_enabled === true,
      mpToken: body.mp_remove_token === true ? null : token || undefined,
    });
    return NextResponse.json({ settings });
  } catch (error) {
    if (error instanceof OrderError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
});
