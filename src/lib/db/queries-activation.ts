import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import {
  generateActivationCode,
  generateProductSlug,
  normalizeActivationCode,
} from "@/lib/activation/codes";
import type { HolderRelation, QrProfile } from "@/types/database";
import {
  resolveProfileType,
  type ProfileType,
} from "@/lib/profile-types";
import {
  createQrProfile,
  findQrProfileById,
  generateUniqueProfileSlug,
} from "@/lib/db/queries";

export type QrProductBatchRow = {
  id: string;
  partner_name: string;
  product_label: string | null;
  notes: string | null;
  quantity: number;
  template_id: string | null;
  template_name: string | null;
  profile_type: ProfileType;
  veterinary_id: string | null;
  veterinary_name: string | null;
  created_at: string;
  unclaimed_count: number;
  claimed_count: number;
  disabled_count: number;
};

export type QrActivationRow = {
  id: string;
  batch_id: string | null;
  profile_id: string | null;
  activation_code: string;
  public_slug: string | null;
  status: "unclaimed" | "claimed" | "disabled";
  claimed_at: string | null;
  claimed_by_user_id: string | null;
  created_at: string;
  partner_name: string | null;
  product_label: string | null;
  profile_type: ProfileType;
};

export type ActivationPublicView = {
  code: string;
  status: QrActivationRow["status"];
  profileType: ProfileType;
  publicSlug: string | null;
  profileId: string | null;
  claimedByCurrentUser: boolean;
};

export class ActivationError extends Error {
  constructor(
    message: string,
    public code:
      | "NOT_FOUND"
      | "DISABLED"
      | "ALREADY_CLAIMED"
      | "TYPE_MISMATCH"
      | "RACE"
      | "INTERNAL",
  ) {
    super(message);
    this.name = "ActivationError";
  }
}

export type UnlinkedProfileOption = {
  id: string;
  slug: string;
  beneficiary_name: string;
  profile_type: ProfileType;
  product_count: number;
};

export async function findActivationByCode(
  rawCode: string,
): Promise<QrActivationRow | null> {
  const code = normalizeActivationCode(rawCode);
  if (!code) return null;

  await ensureBatchProfileTypeColumn();
  const sql = getSql();
  const rows = await sql`
    SELECT
      a.id, a.batch_id, a.profile_id, a.activation_code, a.public_slug,
      a.status, a.claimed_at, a.claimed_by_user_id, a.created_at,
      b.partner_name, b.product_label, b.profile_type
    FROM qr_activations a
    LEFT JOIN qr_product_batches b ON b.id = a.batch_id
    WHERE a.activation_code = ${code}
    LIMIT 1
  `;
  const row = rows[0] as QrActivationRow | undefined;
  if (!row) return null;
  return { ...row, profile_type: resolveProfileType(row.profile_type) };
}

/** El nombre del lote y su etiqueta son datos internos: no van al comprador. */
export function toActivationPublicView(
  row: QrActivationRow,
  currentUserId?: string | null,
): ActivationPublicView {
  return {
    code: row.activation_code,
    status: row.status,
    profileType: resolveProfileType(row.profile_type),
    publicSlug: row.public_slug,
    profileId: row.profile_id,
    claimedByCurrentUser: Boolean(
      currentUserId && row.claimed_by_user_id === currentUserId,
    ),
  };
}

export async function claimActivationForUser(
  rawCode: string,
  userId: string,
  profileData: {
    beneficiary_name: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    instructions: string;
    profile_type?: ProfileType;
    secondary_contact_name?: string | null;
    secondary_contact_phone?: string | null;
    medical_notes?: string;
    allergies?: string;
    blood_type?: string | null;
    health_insurance?: string | null;
    sensitive_data_consent_at?: string | null;
    sensitive_data_consent_version?: string | null;
    pet_breed?: string | null;
    pet_birth_date?: string | null;
    holder_relation?: HolderRelation | null;
    veterinary_id?: string | null;
  },
): Promise<{ profile: QrProfile; activation: QrActivationRow }> {
  const code = normalizeActivationCode(rawCode);
  const activation = await findActivationByCode(code);

  if (!activation) {
    throw new ActivationError("Código no encontrado", "NOT_FOUND");
  }
  if (activation.status === "disabled") {
    throw new ActivationError("Este código fue deshabilitado", "DISABLED");
  }
  if (activation.status === "claimed") {
    if (activation.claimed_by_user_id === userId && activation.profile_id) {
      const sql = getSql();
      const rows = await sql`
        SELECT
          id, tutor_id, slug, profile_type, beneficiary_name,
          emergency_contact_name, emergency_contact_phone,
          secondary_contact_name, secondary_contact_phone,
          instructions, medical_notes, allergies, blood_type,
          pet_breed, pet_birth_date::text AS pet_birth_date,
          clinical_pdf_filename, clinical_pdf_uploaded_at,
          sensitive_data_consent_at, sensitive_data_consent_version,
          is_active, created_at
        FROM qr_profiles
        WHERE id = ${activation.profile_id}
        LIMIT 1
      `;
      const profile = rows[0] as QrProfile | undefined;
      if (profile) {
        return { profile, activation };
      }
    }
    throw new ActivationError(
      activation.claimed_by_user_id === userId
        ? "Este código ya fue activado"
        : "Este código ya fue activado por otra cuenta",
      "ALREADY_CLAIMED",
    );
  }

  const slug = activation.public_slug ?? (await generateUniqueProfileSlug());
  const profile = await createQrProfile({
    tutor_id: userId,
    slug,
    profile_type: resolveProfileType(
      activation.profile_type ?? profileData.profile_type,
    ),
    beneficiary_name: profileData.beneficiary_name,
    emergency_contact_name: profileData.emergency_contact_name,
    emergency_contact_phone: profileData.emergency_contact_phone,
    secondary_contact_name: profileData.secondary_contact_name ?? null,
    secondary_contact_phone: profileData.secondary_contact_phone ?? null,
    instructions: profileData.instructions,
    medical_notes: profileData.medical_notes ?? "",
    allergies: profileData.allergies ?? "",
    blood_type: profileData.blood_type ?? null,
    health_insurance: profileData.health_insurance ?? null,
    sensitive_data_consent_at: profileData.sensitive_data_consent_at ?? null,
    sensitive_data_consent_version:
      profileData.sensitive_data_consent_version ?? null,
    pet_breed: profileData.pet_breed ?? null,
    pet_birth_date: profileData.pet_birth_date ?? null,
    holder_relation: profileData.holder_relation ?? null,
    veterinary_id: profileData.veterinary_id ?? null,
  }).catch((error: unknown) => {
    // Dos personas activando el mismo código a la vez: el perfil de la segunda choca con el slug único.
    if (/duplicate key|unique/i.test(error instanceof Error ? error.message : "")) {
      throw new ActivationError("El código fue activado por otra persona. Probá de nuevo.", "RACE");
    }
    throw error;
  });

  const sql = getSql();
  const updated = await sql`
    UPDATE qr_activations
    SET
      status = 'claimed',
      claimed_at = NOW(),
      claimed_by_user_id = ${userId},
      profile_id = ${profile.id},
      public_slug = ${profile.slug}
    WHERE id = ${activation.id} AND status = 'unclaimed'
    RETURNING id
  `;

  if (!updated[0]) {
    throw new ActivationError(
      "El código fue activado por otra persona. Probá de nuevo.",
      "RACE",
    );
  }

  const refreshed = await findActivationByCode(code);
  if (!refreshed) {
    throw new ActivationError("Error al confirmar activación", "INTERNAL");
  }

  return { profile, activation: refreshed };
}

/** Perfiles del tutor a los que se puede vincular un producto nuevo; primero los que no tienen ninguno. */
export async function listLinkableProfilesForUser(
  userId: string,
  profileType: ProfileType,
): Promise<UnlinkedProfileOption[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      qp.id, qp.slug, qp.beneficiary_name, qp.profile_type,
      (
        SELECT COUNT(*)::int FROM qr_activations qa
        WHERE qa.profile_id = qp.id AND qa.status = 'claimed'
      ) AS product_count
    FROM qr_profiles qp
    WHERE qp.tutor_id = ${userId}
      AND qp.profile_type = ${profileType}
    ORDER BY product_count ASC, qp.created_at DESC
  `;
  return (rows as UnlinkedProfileOption[]).map((row) => ({
    ...row,
    profile_type: resolveProfileType(row.profile_type),
  }));
}

export async function linkActivationToExistingProfile(
  rawCode: string,
  userId: string,
  profileId: string,
): Promise<{ profile: QrProfile; activation: QrActivationRow }> {
  const code = normalizeActivationCode(rawCode);
  const activation = await findActivationByCode(code);

  if (!activation) {
    throw new ActivationError("Código no encontrado", "NOT_FOUND");
  }
  if (activation.status === "disabled") {
    throw new ActivationError("Este código fue deshabilitado", "DISABLED");
  }
  if (activation.status === "claimed") {
    throw new ActivationError(
      activation.claimed_by_user_id === userId
        ? "Este código ya fue activado"
        : "Este código ya fue activado por otra cuenta",
      "ALREADY_CLAIMED",
    );
  }

  const profile = await findQrProfileById(profileId);
  if (!profile || profile.tutor_id !== userId) {
    throw new ActivationError(
      "No encontramos ese perfil en tu cuenta",
      "NOT_FOUND",
    );
  }

  if (
    resolveProfileType(profile.profile_type) !==
    resolveProfileType(activation.profile_type)
  ) {
    throw new ActivationError(
      "Ese perfil no coincide con este producto",
      "TYPE_MISMATCH",
    );
  }

  const sql = getSql();
  const updated = await sql`
    UPDATE qr_activations
    SET
      status = 'claimed',
      claimed_at = NOW(),
      claimed_by_user_id = ${userId},
      profile_id = ${profile.id},
      public_slug = ${profile.slug}
    WHERE id = ${activation.id} AND status = 'unclaimed'
    RETURNING id
  `;

  if (!updated[0]) {
    throw new ActivationError(
      "El código fue activado por otra persona. Probá de nuevo.",
      "RACE",
    );
  }

  const refreshed = await findActivationByCode(code);
  if (!refreshed) {
    throw new ActivationError("Error al confirmar activación", "INTERNAL");
  }

  return { profile, activation: refreshed };
}

export type ProfileProduct = {
  id: string;
  activation_code: string;
  claimed_at: string | null;
};

/** Productos con QR que hoy abren este perfil. */
export async function listProfileProducts(profileId: string): Promise<ProfileProduct[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, activation_code, claimed_at
    FROM qr_activations
    WHERE profile_id = ${profileId} AND status = 'claimed'
    ORDER BY claimed_at ASC
  `;
  return rows as ProfileProduct[];
}

/** Vincula un QR nuevo al perfil y, si se pide, da de baja uno de los que ya tenía. */
export async function addProductToProfile(
  rawCode: string,
  userId: string,
  profileId: string,
  replacesId?: string | null,
): Promise<void> {
  // Se valida antes de vincular: si el QR a reemplazar no es de este perfil, no se toca nada.
  if (replacesId) {
    const products = await listProfileProducts(profileId);
    if (!products.some((product) => product.id === replacesId)) {
      throw new ActivationError("El QR a reemplazar ya no está en este perfil", "NOT_FOUND");
    }
  }

  await linkActivationToExistingProfile(rawCode, userId, profileId);

  // La baja va después: si fallara, quedan los dos activos y nunca ninguno.
  if (replacesId) {
    const sql = getSql();
    await sql`
      UPDATE qr_activations
      SET status = 'disabled'
      WHERE id = ${replacesId} AND profile_id = ${profileId} AND status = 'claimed'
    `;
  }
}

function activationErrorStatus(code: ActivationError["code"]): number {
  if (code === "NOT_FOUND") return 404;
  if (code === "ALREADY_CLAIMED" || code === "RACE") {
    return 409;
  }
  if (code === "TYPE_MISMATCH") return 400;
  if (code === "DISABLED") return 410;
  return 500;
}

export { activationErrorStatus };

export type ActivationStats = {
  batch_count: number;
  total_codes: number;
  unclaimed: number;
  claimed: number;
  disabled: number;
  activation_rate: number;
};

export async function getActivationStats(): Promise<ActivationStats> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM qr_product_batches) AS batch_count,
      COUNT(*)::int AS total_codes,
      COUNT(*) FILTER (WHERE status = 'unclaimed')::int AS unclaimed,
      COUNT(*) FILTER (WHERE status = 'claimed')::int AS claimed,
      COUNT(*) FILTER (WHERE status = 'disabled')::int AS disabled
    FROM qr_activations
  `;
  const row = rows[0] as {
    batch_count: number;
    total_codes: number;
    unclaimed: number;
    claimed: number;
    disabled: number;
  };

  const activation_rate =
    row.total_codes > 0
      ? Math.round((row.claimed / row.total_codes) * 100)
      : 0;

  return { ...row, activation_rate };
}

/** Idempotente: la columna se agregó en 028, pero producción puede no haber corrido la migración. */
let batchProfileTypeReady = false;

export async function ensureBatchProfileTypeColumn(): Promise<void> {
  if (batchProfileTypeReady) return;
  const sql = getSql();
  await sql`
    ALTER TABLE qr_product_batches
      ADD COLUMN IF NOT EXISTS profile_type TEXT NOT NULL DEFAULT 'person'
  `;
  await sql`
    ALTER TABLE qr_product_batches
      DROP CONSTRAINT IF EXISTS qr_product_batches_profile_type_check
  `;
  await sql`
    ALTER TABLE qr_product_batches
      ADD CONSTRAINT qr_product_batches_profile_type_check
      CHECK (profile_type IN ('person', 'pet', 'object'))
  `;
  batchProfileTypeReady = true;
}

export async function getProductBatchById(
  batchId: string,
): Promise<Omit<
  QrProductBatchRow,
  "unclaimed_count" | "claimed_count" | "disabled_count"
> | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      b.id, b.partner_name, b.product_label, b.notes, b.quantity, b.created_at,
      b.template_id, b.profile_type, t.name AS template_name,
      b.veterinary_id, v.name AS veterinary_name
    FROM qr_product_batches b
    LEFT JOIN print_templates t ON t.id = b.template_id
    LEFT JOIN veterinarians v ON v.id = b.veterinary_id
    WHERE b.id = ${batchId}
    LIMIT 1
  `;
  const row = rows[0] as Omit<
    QrProductBatchRow,
    "unclaimed_count" | "claimed_count" | "disabled_count"
  > | undefined;
  if (!row) return null;
  return { ...row, profile_type: resolveProfileType(row.profile_type) };
}

export async function listProductBatches(): Promise<QrProductBatchRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      b.id, b.partner_name, b.product_label, b.notes, b.quantity, b.created_at,
      b.template_id, b.profile_type, t.name AS template_name,
      b.veterinary_id, v.name AS veterinary_name,
      COUNT(*) FILTER (WHERE a.status = 'unclaimed')::int AS unclaimed_count,
      COUNT(*) FILTER (WHERE a.status = 'claimed')::int AS claimed_count,
      COUNT(*) FILTER (WHERE a.status = 'disabled')::int AS disabled_count
    FROM qr_product_batches b
    LEFT JOIN qr_activations a ON a.batch_id = b.id
    LEFT JOIN print_templates t ON t.id = b.template_id
    LEFT JOIN veterinarians v ON v.id = b.veterinary_id
    GROUP BY b.id, t.name, v.name
    ORDER BY b.created_at DESC
  `;
  return (rows as QrProductBatchRow[]).map((row) => ({
    ...row,
    profile_type: resolveProfileType(row.profile_type),
  }));
}

export async function listActivationsByBatch(
  batchId: string,
): Promise<QrActivationRow[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      a.id, a.batch_id, a.profile_id, a.activation_code, a.public_slug,
      a.status, a.claimed_at, a.claimed_by_user_id, a.created_at,
      b.partner_name, b.product_label, b.profile_type
    FROM qr_activations a
    LEFT JOIN qr_product_batches b ON b.id = a.batch_id
    WHERE a.batch_id = ${batchId}
    ORDER BY a.created_at ASC
  `;
  return (rows as QrActivationRow[]).map((row) => ({
    ...row,
    profile_type: resolveProfileType(row.profile_type),
  }));
}

export async function createProductBatch(input: {
  partner_name: string;
  product_label?: string | null;
  notes?: string | null;
  quantity: number;
  template_id?: string | null;
  profile_type?: ProfileType;
}): Promise<{ batch: QrProductBatchRow; activations: QrActivationRow[] }> {
  await ensureBatchProfileTypeColumn();
  const quantity = Math.min(Math.max(input.quantity, 1), 500);
  const profileType = resolveProfileType(input.profile_type);
  const sql = getSql();

  const batchRows = await sql`
    INSERT INTO qr_product_batches (partner_name, product_label, notes, quantity, template_id, profile_type)
    VALUES (
      ${input.partner_name.trim()},
      ${input.product_label?.trim() || null},
      ${input.notes?.trim() || null},
      ${quantity},
      ${input.template_id ?? null},
      ${profileType}
    )
    RETURNING id, partner_name, product_label, notes, quantity, template_id, profile_type, created_at
  `;
  const batch = batchRows[0] as {
    id: string;
    partner_name: string;
    product_label: string | null;
    notes: string | null;
    quantity: number;
    template_id: string | null;
    profile_type: ProfileType;
    created_at: string;
  };

  let templateName: string | null = null;
  if (batch.template_id) {
    const templateRows = await sql`
      SELECT name FROM print_templates WHERE id = ${batch.template_id} LIMIT 1
    `;
    templateName = (templateRows[0] as { name: string } | undefined)?.name ?? null;
  }

  const slugPrefix =
    input.product_label?.trim() || input.partner_name.trim() || "producto";
  const activations: QrActivationRow[] = [];
  const usedCodes = new Set<string>();

  for (let i = 0; i < quantity; i++) {
    let code = generateActivationCode();
    let attempts = 0;
    while (usedCodes.has(code) && attempts < 10) {
      code = generateActivationCode();
      attempts++;
    }
    usedCodes.add(code);

    const publicSlug = generateProductSlug(`${slugPrefix}-${i + 1}`);

    const rows = await sql`
      INSERT INTO qr_activations (batch_id, activation_code, public_slug, status)
      VALUES (${batch.id}, ${code}, ${publicSlug}, 'unclaimed')
      RETURNING
        id, batch_id, profile_id, activation_code, public_slug,
        status, claimed_at, claimed_by_user_id, created_at
    `;
    const row = rows[0] as QrActivationRow;
    activations.push({
      ...row,
      partner_name: batch.partner_name,
      product_label: batch.product_label,
      profile_type: profileType,
    });
  }

  const batchRow: QrProductBatchRow = {
    ...batch,
    profile_type: profileType,
    template_name: templateName,
    veterinary_id: null,
    veterinary_name: null,
    unclaimed_count: quantity,
    claimed_count: 0,
    disabled_count: 0,
  };

  return { batch: batchRow, activations };
}

export async function updateProductBatchProfileType(
  batchId: string,
  profileType: ProfileType,
): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    UPDATE qr_product_batches
    SET profile_type = ${profileType}
    WHERE id = ${batchId}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function updateProductBatchVeterinary(
  batchId: string,
  veterinaryId: string | null,
): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE qr_product_batches
    SET veterinary_id = ${veterinaryId}
    WHERE id = ${batchId}
    RETURNING id
  `;
  return rows.length > 0;
}

/** QR buscado por código para reubicarlo: incluye el lote donde está hoy. */
export type RelocatableQr = {
  id: string;
  activation_code: string;
  status: QrActivationRow["status"];
  batch_id: string | null;
  partner_name: string | null;
  product_label: string | null;
  profile_type: ProfileType;
};

export async function findRelocatableQrs(
  codes: string[],
): Promise<RelocatableQr[]> {
  if (codes.length === 0) return [];
  const sql = getSql();
  const rows = await sql`
    SELECT
      a.id, a.activation_code, a.status, a.batch_id,
      b.partner_name, b.product_label, b.profile_type
    FROM qr_activations a
    LEFT JOIN qr_product_batches b ON b.id = a.batch_id
    WHERE a.activation_code = ANY(${codes})
  `;
  return (rows as RelocatableQr[]).map((row) => ({
    ...row,
    profile_type: resolveProfileType(row.profile_type),
  }));
}

/**
 * Pasa QRs a otro lote. Deja la cantidad de cada lote tocado igual a los
 * códigos que realmente tiene, para que los contadores del panel cierren.
 */
export async function moveActivationsToBatch(
  activationIds: string[],
  targetBatchId: string,
): Promise<{ moved: number; affectedBatchIds: string[] }> {
  if (activationIds.length === 0) return { moved: 0, affectedBatchIds: [] };
  const sql = getSql();

  const before = await sql`
    SELECT DISTINCT batch_id FROM qr_activations
    WHERE id = ANY(${activationIds}) AND batch_id IS NOT NULL
  `;
  const sourceIds = (before as { batch_id: string }[]).map((r) => r.batch_id);

  const moved = await sql`
    UPDATE qr_activations
    SET batch_id = ${targetBatchId}
    WHERE id = ANY(${activationIds})
    RETURNING id
  `;

  const affectedBatchIds = Array.from(new Set([...sourceIds, targetBatchId]));
  await sql`
    UPDATE qr_product_batches b
    SET quantity = (
      SELECT COUNT(*)::int FROM qr_activations a WHERE a.batch_id = b.id
    )
    WHERE b.id = ANY(${affectedBatchIds})
  `;

  return { moved: moved.length, affectedBatchIds };
}

/** Crea un lote vacío (sin generar códigos) para recibir QRs ya existentes. */
export async function createEmptyProductBatch(input: {
  partner_name: string;
  product_label?: string | null;
  notes?: string | null;
  profile_type: ProfileType;
}): Promise<{ id: string }> {
  await ensureBatchProfileTypeColumn();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO qr_product_batches (partner_name, product_label, notes, quantity, profile_type)
    VALUES (
      ${input.partner_name.trim()},
      ${input.product_label?.trim() || null},
      ${input.notes?.trim() || null},
      0,
      ${input.profile_type}
    )
    RETURNING id
  `;
  return rows[0] as { id: string };
}
