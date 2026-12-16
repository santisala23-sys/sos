import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { accessDenied, requireProfileAccess } from "@/lib/api/profile-access";
import { parseActivationInput } from "@/lib/activation/codes";
import {
  ActivationError,
  activationErrorStatus,
  addProductToProfile,
  listProfileProducts,
} from "@/lib/db/queries-activation";

/** Solo el titular ve y cambia los productos de un perfil. */
async function requireOwner(profileId: string, userId: string | null) {
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const access = await requireProfileAccess(profileId, userId);
  if (access instanceof NextResponse) return access;
  return access.kind === "owner"
    ? null
    : accessDenied("Solo el titular puede cambiar los QR del perfil");
}

export const GET = withApi({ rateLimit: "api" }, async (_request, context, meta) => {
  const id = (await context.params)?.id ?? "";
  const denied = await requireOwner(id, meta.userId);
  if (denied) return denied;
  return NextResponse.json({ products: await listProfileProducts(id) });
});

// Mismo límite que activar: frena a quien pruebe códigos al azar.
export const POST = withApi({ rateLimit: "auth" }, async (request, context, meta) => {
  const id = (await context.params)?.id ?? "";
  const denied = await requireOwner(id, meta.userId);
  if (denied) return denied;

  const body = (await request.json()) as { code?: unknown; replaces?: unknown };
  const code = typeof body.code === "string" ? parseActivationInput(body.code) : "";
  if (!code) {
    return NextResponse.json({ error: "Ingresá el código del QR nuevo" }, { status: 400 });
  }
  const replaces = typeof body.replaces === "string" ? body.replaces : null;

  try {
    await addProductToProfile(code, meta.userId!, id, replaces);
  } catch (error) {
    if (error instanceof ActivationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: activationErrorStatus(error.code) },
      );
    }
    throw error;
  }

  return NextResponse.json({ products: await listProfileProducts(id) });
});
