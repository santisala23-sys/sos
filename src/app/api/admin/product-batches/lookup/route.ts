import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseActivationInput } from "@/lib/activation/codes";
import {
  ensureBatchProfileTypeColumn,
  findRelocatableQrs,
} from "@/lib/db/queries-activation";

/** Busca un QR por su código o por el enlace que trae (para reubicarlo). */
export const GET = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request) => {
    const input = new URL(request.url).searchParams.get("code") ?? "";
    const code = parseActivationInput(input);
    if (code.length < 4) {
      return NextResponse.json({ error: "Código inválido" }, { status: 400 });
    }
    await ensureBatchProfileTypeColumn();
    const [qr] = await findRelocatableQrs([code]);
    if (!qr) {
      return NextResponse.json(
        { error: `No existe el código ${code}` },
        { status: 404 },
      );
    }
    return NextResponse.json({ qr });
  },
);
