import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseActivationInput } from "@/lib/activation/codes";
import {
  createEmptyProductBatch,
  ensureBatchProfileTypeColumn,
  findRelocatableQrs,
  getProductBatchById,
  moveActivationsToBatch,
} from "@/lib/db/queries-activation";
import { isProfileType } from "@/lib/profile-types";

const MAX_CODES = 500;

export const POST = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request) => {
    let body: {
      codes?: unknown;
      target_batch_id?: string;
      new_batch?: {
        partner_name?: string;
        product_label?: string;
        notes?: string;
      };
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }

    if (!Array.isArray(body.codes) || body.codes.length === 0) {
      return NextResponse.json(
        { error: "Escaneá al menos un QR" },
        { status: 400 },
      );
    }
    const codes = Array.from(
      new Set(
        body.codes
          .filter((c): c is string => typeof c === "string")
          .map(parseActivationInput)
          .filter(Boolean),
      ),
    );
    if (codes.length === 0 || codes.length > MAX_CODES) {
      return NextResponse.json(
        { error: `Pasá entre 1 y ${MAX_CODES} códigos` },
        { status: 400 },
      );
    }

    const newBatchName = body.new_batch?.partner_name?.trim();
    if (!body.target_batch_id && !newBatchName) {
      return NextResponse.json(
        { error: "Elegí un lote o creá uno nuevo" },
        { status: 400 },
      );
    }

    await ensureBatchProfileTypeColumn();
    const qrs = await findRelocatableQrs(codes);
    const found = new Set(qrs.map((q) => q.activation_code));
    const missing = codes.filter((c) => !found.has(c));
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `No existen estos códigos: ${missing.join(", ")}` },
        { status: 404 },
      );
    }

    // La categoría del lote define el formulario de activación: no se mezclan.
    const types = new Set(qrs.map((q) => q.profile_type));
    if (types.size > 1) {
      return NextResponse.json(
        {
          error:
            "Los QR son de categorías distintas (persona, mascota u objeto). Movelos por separado.",
        },
        { status: 400 },
      );
    }
    const qrType = qrs[0].profile_type;

    let targetBatchId = body.target_batch_id;
    if (targetBatchId) {
      const target = await getProductBatchById(targetBatchId);
      if (!target) {
        return NextResponse.json(
          { error: "Lote destino no encontrado" },
          { status: 404 },
        );
      }
      if (target.profile_type !== qrType) {
        return NextResponse.json(
          {
            error:
              "Ese lote es de otra categoría que estos QR. Elegí uno de la misma o creá un lote nuevo.",
          },
          { status: 400 },
        );
      }
    } else {
      if (!isProfileType(qrType)) {
        return NextResponse.json({ error: "Categoría inválida" }, { status: 400 });
      }
      const created = await createEmptyProductBatch({
        partner_name: newBatchName!,
        product_label: body.new_batch?.product_label,
        notes: body.new_batch?.notes,
        profile_type: qrType,
      });
      targetBatchId = created.id;
    }

    const toMove = qrs.filter((q) => q.batch_id !== targetBatchId);
    const result = await moveActivationsToBatch(
      toMove.map((q) => q.id),
      targetBatchId!,
    );

    return NextResponse.json({
      moved: result.moved,
      already_there: qrs.length - toMove.length,
      target_batch_id: targetBatchId,
    });
  },
);
