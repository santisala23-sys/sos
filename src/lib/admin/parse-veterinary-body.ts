import type { VeterinaryInput } from "@/lib/db/queries-veterinaries";
import { findActiveVeterinaryById } from "@/lib/db/queries-veterinaries";

type ParseResult =
  | { ok: true; data: VeterinaryInput }
  | { ok: false; error: string };

export function parseVeterinaryBody(body: unknown): ParseResult {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Datos inválidos" };
  }
  const record = body as Record<string, unknown>;

  const name = typeof record.name === "string" ? record.name.trim() : "";
  if (name.length < 1 || name.length > 160) {
    return { ok: false, error: "El nombre debe tener entre 1 y 160 caracteres" };
  }

  const address = typeof record.address === "string" ? record.address.trim().slice(0, 200) : "";
  const phone = typeof record.phone === "string" ? record.phone.trim().slice(0, 40) : "";

  let sortOrder = 0;
  if (record.sort_order !== undefined && record.sort_order !== null && record.sort_order !== "") {
    const n = Number(record.sort_order);
    if (!Number.isInteger(n) || n < -1000 || n > 1000) {
      return { ok: false, error: "Orden inválido" };
    }
    sortOrder = n;
  }

  const isActive = record.is_active === false ? false : true;

  return {
    ok: true,
    data: { name, address, phone, sortOrder, isActive },
  };
}

export function parseVeterinaryId(value: unknown): string | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return "invalid";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    return "invalid";
  }
  return value;
}

export async function resolvePetVeterinaryId(
  value: unknown,
): Promise<{ ok: true; veterinaryId: string | null } | { ok: false; error: string }> {
  const parsed = parseVeterinaryId(value);
  if (parsed === "invalid") {
    return { ok: false, error: "Veterinaria inválida" };
  }
  if (parsed === null) {
    return { ok: true, veterinaryId: null };
  }
  const vet = await findActiveVeterinaryById(parsed);
  if (!vet) {
    return { ok: false, error: "Elegí una veterinaria de la lista" };
  }
  return { ok: true, veterinaryId: parsed };
}