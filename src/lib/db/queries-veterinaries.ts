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

export type VeterinaryAdminRow = VeterinaryRow & {
  active_qrs: number;
  batch_count: number;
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

export async function listVeterinariesAdmin(): Promise<VeterinaryAdminRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      v.id, v.name, v.address, v.phone, v.sort_order, v.is_active, v.created_at, v.updated_at,
      (
        SELECT COUNT(DISTINCT a.id)::int
        FROM qr_activations a
        LEFT JOIN qr_product_batches b ON b.id = a.batch_id
        LEFT JOIN qr_profiles p ON p.id = a.profile_id
        WHERE a.status = 'claimed' AND (b.veterinary_id = v.id OR p.veterinary_id = v.id)
      ) AS active_qrs,
      (SELECT COUNT(*)::int FROM qr_product_batches b WHERE b.veterinary_id = v.id) AS batch_count
    FROM veterinarians v
    ORDER BY v.sort_order ASC, v.name ASC
  `;
  return rows as VeterinaryAdminRow[];
}

export type VeterinaryBatchRow = {
  id: string;
  partner_name: string;
  product_label: string | null;
  quantity: number;
  created_at: string;
};

export type VeterinaryQrRow = {
  id: string;
  activation_code: string;
  status: "unclaimed" | "claimed" | "disabled";
  claimed_at: string | null;
  batch_partner: string | null;
  profile_slug: string | null;
  beneficiary_name: string | null;
  scan_count: number;
  sos_count: number;
  last_scan_at: string | null;
};

export type VeterinaryScanEvent = {
  id: string;
  scanned_at: string;
  alert_type: "scan" | "sos";
  activation_code: string;
  beneficiary_name: string | null;
};

export type VeterinaryDetail = {
  veterinary: VeterinaryRow;
  batches: VeterinaryBatchRow[];
  qrs: VeterinaryQrRow[];
  scans: VeterinaryScanEvent[];
};

/** QRs de una veterinaria: los de sus lotes más los activados eligiéndola en el selector. */
export async function getVeterinaryDetail(id: string): Promise<VeterinaryDetail | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const vets = await sql`
    SELECT id, name, address, phone, sort_order, is_active, created_at, updated_at
    FROM veterinarians WHERE id = ${id} LIMIT 1
  `;
  const veterinary = vets[0] as VeterinaryRow | undefined;
  if (!veterinary) return null;

  const [batches, qrs, scans] = await Promise.all([
    sql`
      SELECT id, partner_name, product_label, quantity, created_at
      FROM qr_product_batches
      WHERE veterinary_id = ${id}
      ORDER BY created_at DESC
    `,
    sql`
      SELECT
        a.id, a.activation_code, a.status, a.claimed_at,
        b.partner_name AS batch_partner,
        p.slug AS profile_slug, p.beneficiary_name,
        COALESCE(sc.scan_count, 0)::int AS scan_count,
        COALESCE(sc.sos_count, 0)::int AS sos_count,
        sc.last_scan_at
      FROM qr_activations a
      LEFT JOIN qr_product_batches b ON b.id = a.batch_id
      LEFT JOIN qr_profiles p ON p.id = a.profile_id
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) AS scan_count,
          COUNT(*) FILTER (WHERE alert_type = 'sos') AS sos_count,
          MAX(scanned_at) AS last_scan_at
        FROM scan_logs WHERE profile_id = p.id
      ) sc ON TRUE
      WHERE b.veterinary_id = ${id} OR p.veterinary_id = ${id}
      ORDER BY (a.status = 'claimed') DESC, a.claimed_at DESC NULLS LAST, a.created_at ASC, a.activation_code ASC
    `,
    sql`
      SELECT sl.id, sl.scanned_at, sl.alert_type, a.activation_code, p.beneficiary_name
      FROM scan_logs sl
      JOIN qr_profiles p ON p.id = sl.profile_id
      JOIN qr_activations a ON a.profile_id = p.id
      LEFT JOIN qr_product_batches b ON b.id = a.batch_id
      WHERE b.veterinary_id = ${id} OR p.veterinary_id = ${id}
      ORDER BY sl.scanned_at DESC
      LIMIT 100
    `,
  ]);

  return {
    veterinary,
    batches: batches as VeterinaryBatchRow[],
    qrs: qrs as VeterinaryQrRow[],
    scans: scans as VeterinaryScanEvent[],
  };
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