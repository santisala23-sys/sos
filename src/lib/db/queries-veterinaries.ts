import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";

export type VeterinaryRow = {
  id: string;
  name: string;
  address: string;
  phone: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type VeterinaryPublic = Pick<VeterinaryRow, "id" | "name" | "address" | "phone">;

export type VeterinaryInput = {
  name: string;
  address: string;
  phone: string;
  sortOrder: number;
  isActive: boolean;
};

export async function listActiveVeterinaries(): Promise<VeterinaryPublic[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, address, phone
    FROM veterinarians
    WHERE is_active = TRUE
    ORDER BY sort_order ASC, name ASC
  `;
  return rows as VeterinaryPublic[];
}

export async function listVeterinariesAdmin(): Promise<VeterinaryRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, address, phone, sort_order, is_active, created_at, updated_at
    FROM veterinarians
    ORDER BY sort_order ASC, name ASC
  `;
  return rows as VeterinaryRow[];
}

export async function findActiveVeterinaryById(id: string): Promise<VeterinaryPublic | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, address, phone
    FROM veterinarians
    WHERE id = ${id} AND is_active = TRUE
    LIMIT 1
  `;
  return (rows[0] as VeterinaryPublic | undefined) ?? null;
}

export async function createVeterinary(input: VeterinaryInput): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
  INSERT INTO veterinarians (name, address, phone, sort_order, is_active)
  VALUES (
    ${input.name},
    ${input.address},
    ${input.phone},
    ${input.sortOrder},
    ${input.isActive}
  )
  RETURNING id
  `;
  return (rows[0] as { id: string }).id;
}

export async function updateVeterinary(id: string, input: VeterinaryInput): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE veterinarians
    SET
      name = ${input.name},
      address = ${input.address},
      phone = ${input.phone},
      sort_order = ${input.sortOrder},
      is_active = ${input.isActive},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteVeterinary(id: string): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM veterinarians WHERE id = ${id} RETURNING id
  `;
  return rows.length > 0;
}