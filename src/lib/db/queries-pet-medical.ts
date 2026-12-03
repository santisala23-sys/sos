import type {
  PetPreventiveDose,
  PetPreventiveItem,
  PetVisitAttachmentMeta,
  PetVetVisit,
  PetWeightEntry,
  PetWeightSource,
  PreventiveKind,
  VetAccessToken,
  VisitTag,
} from "@/types/database";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_VISIT = 3;
const ALLOWED_ATTACHMENT_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

export type VetViewPet = {
  id: string;
  tutor_id: string;
  beneficiary_name: string;
  slug: string;
  allergies: string | null;
  medical_notes: string | null;
  pet_breed: string | null;
  pet_birth_date: string | null;
  latest_weight_kg: number | null;
  avatar_b64: string | null;
  avatar_mime: string | null;
};

export type VisitAttachmentInput = {
  filename: string;
  mime: string;
  base64Data: string;
};

function sanitizeBase64(input: string): string {
  const commaIdx = input.indexOf(",");
  const withoutPrefix =
    input.startsWith("data:") && commaIdx >= 0
      ? input.slice(commaIdx + 1)
      : input;
  return withoutPrefix.replace(/[^A-Za-z0-9+/=]/g, "");
}

function assertValidAttachment(file: VisitAttachmentInput): string {
  const mime = file.mime.toLowerCase().split(";")[0]?.trim() ?? "";
  if (!ALLOWED_ATTACHMENT_MIMES.has(mime)) {
    throw new Error("Archivo no permitido (JPEG, PNG, WebP, GIF o PDF)");
  }
  const clean = sanitizeBase64(file.base64Data);
  const bytes = Buffer.from(clean, "base64").byteLength;
  if (bytes <= 0) throw new Error("Archivo vacío");
  if (bytes > MAX_ATTACHMENT_BYTES) {
    throw new Error("Cada archivo puede pesar hasta 3 MB");
  }
  return clean;
}

function mapAttachments(raw: unknown): PetVisitAttachmentMeta[] {
  if (!raw) return [];
  if (typeof raw === "string") {
    try {
      return mapAttachments(JSON.parse(raw));
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((a): a is Record<string, unknown> => !!a && typeof a === "object")
    .map((a) => ({
      id: String(a.id),
      filename: String(a.filename ?? "archivo"),
      mime: String(a.mime ?? "application/octet-stream"),
    }));
}

function mapVisit(row: Record<string, unknown>): PetVetVisit {
  return {
    id: String(row.id),
    pet_id: String(row.pet_id),
    visit_date: String(row.visit_date),
    summary: String(row.summary),
    indications: String(row.indications ?? ""),
    tags: (row.tags as VisitTag[]) ?? [],
    verified_by_vet: Boolean(row.verified_by_vet),
    vet_name: (row.vet_name as string | null) ?? null,
    vet_license: (row.vet_license as string | null) ?? null,
    created_at: String(row.created_at),
    attachments: mapAttachments(row.attachments),
  };
}

function mapWeightEntry(row: Record<string, unknown>): PetWeightEntry {
  return {
    id: String(row.id),
    pet_id: String(row.pet_id),
    weight_kg: Number(row.weight_kg),
    // ISO completo: String(Date) pierde los milisegundos y desordena el gráfico.
    recorded_at:
      row.recorded_at instanceof Date
        ? row.recorded_at.toISOString()
        : String(row.recorded_at),
    source: row.source as PetWeightSource,
    visit_id: row.visit_id ? String(row.visit_id) : null,
    notes: String(row.notes ?? ""),
    vet_name: (row.vet_name as string | null) ?? null,
  };
}

function mapPreventive(row: Record<string, unknown>): PetPreventiveItem {
  return {
    id: String(row.id),
    pet_id: String(row.pet_id),
    kind: row.kind as PreventiveKind,
    name: String(row.name),
    last_applied_at: row.last_applied_at
      ? String(row.last_applied_at)
      : null,
    next_due_at: row.next_due_at ? String(row.next_due_at) : null,
    notes: String(row.notes ?? ""),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    doses: Array.isArray(row.doses) ? (row.doses as PetPreventiveDose[]) : [],
  };
}

const DOSES_JSON = `
  COALESCE(
    (
      SELECT json_agg(
        json_build_object('id', d.id, 'applied_at', d.applied_at::text, 'source', d.source)
        ORDER BY d.applied_at DESC
      )
      FROM pet_preventive_doses d
      WHERE d.item_id = i.id
    ),
    '[]'::json
  ) AS doses
`;

async function getPreventiveItem(itemId: string): Promise<PetPreventiveItem | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      i.id, i.pet_id, i.kind, i.name,
      i.last_applied_at::text AS last_applied_at,
      i.next_due_at::text AS next_due_at,
      i.notes, i.created_at, i.updated_at,
      ${sql.unsafe(DOSES_JSON)}
    FROM pet_preventive_items i
    WHERE i.id = ${itemId}
    LIMIT 1
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  return row ? mapPreventive(row) : null;
}

/** La fecha "última aplicación" del ítem es siempre la dosis más reciente. */
async function syncLastApplied(itemId: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE pet_preventive_items
    SET last_applied_at = (
      SELECT MAX(applied_at) FROM pet_preventive_doses WHERE item_id = ${itemId}
    )
    WHERE id = ${itemId}
  `;
}

async function recordDose(
  itemId: string,
  appliedAt: string,
  source: "tutor" | "vet",
): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO pet_preventive_doses (item_id, applied_at, source)
    VALUES (${itemId}, ${appliedAt}::date, ${source})
    ON CONFLICT (item_id, applied_at) DO NOTHING
  `;
}

/** Registra la dosis que vino en un alta o edición y devuelve el ítem completo. */
async function withDose(
  row: Record<string, unknown> | undefined,
  appliedAt: string | null | undefined,
  source: "tutor" | "vet",
): Promise<PetPreventiveItem | null> {
  if (!row) return null;
  const itemId = String(row.id);
  if (appliedAt) await recordDose(itemId, appliedAt, source);
  await syncLastApplied(itemId);
  return getPreventiveItem(itemId);
}

/** Marca una aplicación nueva (o una vieja que faltaba) en un ítem existente. */
export async function applyPreventiveDoseForTutor(
  petId: string,
  tutorId: string,
  itemId: string,
  data: { applied_at: string; next_due_at: string | null },
): Promise<PetPreventiveItem | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT i.last_applied_at::text AS last_applied_at
    FROM pet_preventive_items i
    INNER JOIN qr_profiles p ON p.id = i.pet_id
    WHERE i.id = ${itemId}
      AND i.pet_id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    LIMIT 1
  `;
  const current = rows[0] as { last_applied_at: string | null } | undefined;
  if (!current) return null;

  await recordDose(itemId, data.applied_at, "tutor");
  // Una dosis anterior a la última solo completa el historial: no cambia la próxima.
  if (!current.last_applied_at || data.applied_at >= current.last_applied_at) {
    await sql`
      UPDATE pet_preventive_items
      SET next_due_at = ${data.next_due_at}::date
      WHERE id = ${itemId}
    `;
  }
  await syncLastApplied(itemId);
  return getPreventiveItem(itemId);
}

export async function deletePreventiveDoseForTutor(
  petId: string,
  tutorId: string,
  itemId: string,
  doseId: string,
): Promise<PetPreventiveItem | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM pet_preventive_doses d
    USING pet_preventive_items i, qr_profiles p
    WHERE d.id = ${doseId}
      AND d.item_id = ${itemId}
      AND i.id = d.item_id
      AND i.pet_id = ${petId}
      AND p.id = i.pet_id
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING d.id
  `;
  if (!rows[0]) return null;
  await syncLastApplied(itemId);
  return getPreventiveItem(itemId);
}

export async function createVetAccessToken(
  petId: string,
  tutorId: string,
): Promise<VetAccessToken | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();

  const rows = await sql`
    INSERT INTO vet_access_tokens (pet_id, expires_at)
    SELECT p.id, ${expiresAt}::timestamptz
    FROM qr_profiles p
    WHERE p.id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    RETURNING id, pet_id, token::text AS token, expires_at, created_at
  `;

  return (rows[0] as VetAccessToken | undefined) ?? null;
}

export async function getPetByValidVetToken(
  token: string,
): Promise<VetViewPet | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      p.id,
      p.tutor_id,
      p.beneficiary_name,
      p.slug,
      p.allergies,
      p.medical_notes,
      p.pet_breed,
      p.pet_birth_date::text AS pet_birth_date,
      (
        SELECT w.weight_kg::float
        FROM pet_weight_entries w
        WHERE w.pet_id = p.id
        ORDER BY w.recorded_at DESC, w.id DESC
        LIMIT 1
      ) AS latest_weight_kg,
      CASE WHEN p.avatar_data IS NOT NULL THEN encode(p.avatar_data, 'base64') ELSE NULL END AS avatar_b64,
      p.avatar_mime
    FROM vet_access_tokens t
    INNER JOIN qr_profiles p ON p.id = t.pet_id
    WHERE t.token = ${token}::uuid
      AND t.expires_at > NOW()
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    LIMIT 1
  `;
  return (rows[0] as VetViewPet | undefined) ?? null;
}

async function assertPetOwnedByTutor(
  petId: string,
  tutorId: string,
): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT id FROM qr_profiles
    WHERE id = ${petId}
      AND tutor_id = ${tutorId}
      AND profile_type = 'pet'
      AND profile_pro_active(id)
    LIMIT 1
  `;
  return Boolean(rows[0]);
}

export async function listPetVetVisits(petId: string): Promise<PetVetVisit[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      v.id, v.pet_id, v.visit_date::text AS visit_date,
      v.summary, v.indications, v.tags, v.verified_by_vet,
      v.vet_name, v.vet_license, v.created_at,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', a.id,
              'filename', a.filename,
              'mime', a.mime
            )
            ORDER BY a.created_at ASC
          )
          FROM pet_vet_visit_attachments a
          WHERE a.visit_id = v.id
        ),
        '[]'::json
      ) AS attachments
    FROM pet_vet_visits v
    WHERE v.pet_id = ${petId}
    ORDER BY v.visit_date DESC, v.created_at DESC
  `;
  return (rows as Record<string, unknown>[]).map(mapVisit);
}

export async function listPetVetVisitsForTutor(
  petId: string,
  tutorId: string,
): Promise<PetVetVisit[] | null> {
  if (!(await assertPetOwnedByTutor(petId, tutorId))) return null;
  return listPetVetVisits(petId);
}

export type VisitInsertInput = {
  visit_date: string;
  summary: string;
  indications?: string;
  tags?: VisitTag[];
  verified_by_vet: boolean;
  vet_name?: string | null;
  vet_license?: string | null;
  attachments?: VisitAttachmentInput[];
  weight_kg?: number | null;
};

async function insertWeightForVisit(
  petId: string,
  visitId: string,
  visitDate: string,
  source: PetWeightSource,
  weightKg: number,
  vetName?: string | null,
): Promise<void> {
  await ensureDeferredMigrations();
  const sql = getSql();
  // Una visita de hoy lleva la hora real, para que quede como el último peso.
  await sql`
    INSERT INTO pet_weight_entries (
      pet_id, weight_kg, recorded_at, source, visit_id, vet_name
    )
    VALUES (
      ${petId},
      ${weightKg},
      CASE
        WHEN ${visitDate}::date = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Argentina/Buenos_Aires')::date
          THEN CURRENT_TIMESTAMP
        ELSE ${visitDate}::date + TIME '12:00'
      END,
      ${source},
      ${visitId},
      ${vetName?.trim() || null}
    )
  `;
}

export async function listPetWeightEntries(
  petId: string,
  limit = 20,
): Promise<PetWeightEntry[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      id, pet_id, weight_kg::float AS weight_kg,
      recorded_at, source, visit_id, notes, vet_name
    FROM pet_weight_entries
    WHERE pet_id = ${petId}
    ORDER BY recorded_at DESC, id DESC
    LIMIT ${limit}
  `;
  return (rows as Record<string, unknown>[]).map(mapWeightEntry);
}

export async function listPetWeightEntriesForTutor(
  petId: string,
  tutorId: string,
  limit = 20,
): Promise<PetWeightEntry[] | null> {
  if (!(await assertPetOwnedByTutor(petId, tutorId))) return null;
  return listPetWeightEntries(petId, limit);
}

export async function insertPetWeightEntryForTutor(
  petId: string,
  tutorId: string,
  data: {
    weight_kg: number;
    notes?: string;
    recorded_at?: string;
  },
): Promise<PetWeightEntry | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const notes = data.notes?.trim().slice(0, 500) ?? "";
  const recordedAt = data.recorded_at ?? new Date().toISOString();
  const rows = await sql`
    INSERT INTO pet_weight_entries (pet_id, weight_kg, recorded_at, source, notes)
    SELECT
      p.id,
      ${data.weight_kg},
      ${recordedAt}::timestamptz,
      'tutor',
      ${notes}
    FROM qr_profiles p
    WHERE p.id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING
      id, pet_id, weight_kg::float AS weight_kg,
      recorded_at, source, visit_id, notes, vet_name
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  return row ? mapWeightEntry(row) : null;
}

async function insertVisitAttachments(
  visitId: string,
  attachments: VisitAttachmentInput[] | undefined,
): Promise<PetVisitAttachmentMeta[]> {
  if (!attachments?.length) return [];
  if (attachments.length > MAX_ATTACHMENTS_PER_VISIT) {
    throw new Error(`Máximo ${MAX_ATTACHMENTS_PER_VISIT} archivos por visita`);
  }

  const sql = getSql();
  const saved: PetVisitAttachmentMeta[] = [];

  for (const file of attachments) {
    const clean = assertValidAttachment(file);
    const mime = file.mime.toLowerCase().split(";")[0]?.trim() ?? file.mime;
    const filename = (file.filename.trim() || "archivo").slice(0, 255);
    const rows = await sql`
      INSERT INTO pet_vet_visit_attachments (visit_id, filename, mime, file_data)
      VALUES (
        ${visitId},
        ${filename},
        ${mime},
        decode(${clean}, 'base64')
      )
      RETURNING id, filename, mime
    `;
    const row = rows[0] as PetVisitAttachmentMeta | undefined;
    if (row) saved.push(row);
  }

  return saved;
}

export async function insertVisitByTutor(
  petId: string,
  tutorId: string,
  data: Omit<VisitInsertInput, "verified_by_vet">,
): Promise<PetVetVisit | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const tags = data.tags ?? [];
  const rows = await sql`
    INSERT INTO pet_vet_visits (
      pet_id, visit_date, summary, indications, tags,
      verified_by_vet, vet_name, vet_license
    )
    SELECT
      p.id,
      ${data.visit_date}::date,
      ${data.summary},
      ${data.indications?.trim() || ""},
      ${tags}::text[],
      FALSE,
      ${data.vet_name?.trim() || null},
      ${data.vet_license?.trim() || null}
    FROM qr_profiles p
    WHERE p.id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING
      id, pet_id, visit_date::text AS visit_date,
      summary, indications, tags, verified_by_vet,
      vet_name, vet_license, created_at
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;

  const visit = mapVisit(row);
  visit.attachments = await insertVisitAttachments(
    visit.id,
    data.attachments,
  );
  if (data.weight_kg != null) {
    await insertWeightForVisit(
      petId,
      visit.id,
      data.visit_date,
      "tutor",
      data.weight_kg,
      data.vet_name,
    );
  }
  return visit;
}

export type VetVisitInsertResult = {
  visit: PetVetVisit;
  tutor_id: string;
  pet_name: string;
};

export async function insertVisitByVet(
  token: string,
  data: Omit<VisitInsertInput, "verified_by_vet"> & {
    vet_name: string;
    vet_license: string;
  },
): Promise<VetVisitInsertResult | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const tags = data.tags ?? [];
  const rows = await sql`
    WITH inserted AS (
      INSERT INTO pet_vet_visits (
        pet_id, visit_date, summary, indications, tags,
        verified_by_vet, vet_name, vet_license
      )
      SELECT
        t.pet_id,
        ${data.visit_date}::date,
        ${data.summary},
        ${data.indications?.trim() || ""},
        ${tags}::text[],
        TRUE,
        ${data.vet_name},
        ${data.vet_license}
      FROM vet_access_tokens t
      INNER JOIN qr_profiles p ON p.id = t.pet_id
      WHERE t.token = ${token}::uuid
        AND t.expires_at > NOW()
        AND p.profile_type = 'pet'
        AND profile_pro_active(p.id)
        AND p.is_active = TRUE
      RETURNING
        id, pet_id, visit_date::text AS visit_date,
        summary, indications, tags, verified_by_vet,
        vet_name, vet_license, created_at
    )
    SELECT
      i.*,
      p.tutor_id,
      p.beneficiary_name AS pet_name
    FROM inserted i
    INNER JOIN qr_profiles p ON p.id = i.pet_id
  `;

  const row = rows[0] as
    | (Record<string, unknown> & { tutor_id: string; pet_name: string })
    | undefined;
  if (!row) return null;

  const visit = mapVisit(row);
  visit.attachments = await insertVisitAttachments(
    visit.id,
    data.attachments,
  );

  if (data.weight_kg != null) {
    await insertWeightForVisit(
      visit.pet_id,
      visit.id,
      data.visit_date,
      "vet",
      data.weight_kg,
      data.vet_name,
    );
  }

  return {
    visit,
    tutor_id: row.tutor_id,
    pet_name: row.pet_name,
  };
}

export async function listPreventiveItems(
  petId: string,
): Promise<PetPreventiveItem[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      i.id, i.pet_id, i.kind, i.name,
      i.last_applied_at::text AS last_applied_at,
      i.next_due_at::text AS next_due_at,
      i.notes, i.created_at, i.updated_at,
      ${sql.unsafe(DOSES_JSON)}
    FROM pet_preventive_items i
    WHERE i.pet_id = ${petId}
    ORDER BY
      i.kind ASC,
      i.next_due_at ASC NULLS LAST,
      i.name ASC
  `;
  return (rows as Record<string, unknown>[]).map(mapPreventive);
}

export async function listPreventiveItemsForTutor(
  petId: string,
  tutorId: string,
): Promise<PetPreventiveItem[] | null> {
  if (!(await assertPetOwnedByTutor(petId, tutorId))) return null;
  return listPreventiveItems(petId);
}

export async function insertPreventiveItemForTutor(
  petId: string,
  tutorId: string,
  data: {
    kind: PreventiveKind;
    name: string;
    last_applied_at?: string | null;
    next_due_at?: string | null;
    notes?: string;
  },
): Promise<PetPreventiveItem | null> {
  await ensurePreventiveCheckupKind();
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO pet_preventive_items (
      pet_id, kind, name, last_applied_at, next_due_at, notes
    )
    SELECT
      p.id,
      ${data.kind},
      ${data.name.trim()},
      ${data.last_applied_at || null}::date,
      ${data.next_due_at || null}::date,
      ${data.notes?.trim() || ""}
    FROM qr_profiles p
    WHERE p.id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING
      id, pet_id, kind, name,
      last_applied_at::text AS last_applied_at,
      next_due_at::text AS next_due_at,
      notes, created_at, updated_at
  `;
  return withDose(
    rows[0] as Record<string, unknown> | undefined,
    data.last_applied_at,
    "tutor",
  );
}

export async function updatePreventiveItemForTutor(
  petId: string,
  tutorId: string,
  itemId: string,
  data: {
    name: string;
    last_applied_at: string | null;
    next_due_at: string | null;
    notes: string;
  },
): Promise<PetPreventiveItem | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE pet_preventive_items i
    SET
      name = ${data.name.trim()},
      last_applied_at = ${data.last_applied_at || null}::date,
      next_due_at = ${data.next_due_at || null}::date,
      notes = ${data.notes.trim()}
    FROM qr_profiles p
    WHERE i.id = ${itemId}
      AND i.pet_id = ${petId}
      AND p.id = i.pet_id
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING
      i.id, i.pet_id, i.kind, i.name,
      i.last_applied_at::text AS last_applied_at,
      i.next_due_at::text AS next_due_at,
      i.notes, i.created_at, i.updated_at
  `;
  return withDose(
    rows[0] as Record<string, unknown> | undefined,
    data.last_applied_at,
    "tutor",
  );
}

export async function deletePreventiveItemForTutor(
  petId: string,
  tutorId: string,
  itemId: string,
): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM pet_preventive_items i
    USING qr_profiles p
    WHERE i.id = ${itemId}
      AND i.pet_id = ${petId}
      AND p.id = i.pet_id
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    RETURNING i.id
  `;
  return Boolean(rows[0]);
}

export async function insertPreventiveItemByVet(
  token: string,
  data: {
    kind: PreventiveKind;
    name: string;
    last_applied_at?: string | null;
    next_due_at?: string | null;
    notes?: string;
  },
): Promise<PetPreventiveItem | null> {
  await ensurePreventiveCheckupKind();
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO pet_preventive_items (
      pet_id, kind, name, last_applied_at, next_due_at, notes
    )
    SELECT
      t.pet_id,
      ${data.kind},
      ${data.name.trim()},
      ${data.last_applied_at || null}::date,
      ${data.next_due_at || null}::date,
      ${data.notes?.trim() || ""}
    FROM vet_access_tokens t
    INNER JOIN qr_profiles p ON p.id = t.pet_id
    WHERE t.token = ${token}::uuid
      AND t.expires_at > NOW()
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    RETURNING
      id, pet_id, kind, name,
      last_applied_at::text AS last_applied_at,
      next_due_at::text AS next_due_at,
      notes, created_at, updated_at
  `;
  return withDose(
    rows[0] as Record<string, unknown> | undefined,
    data.last_applied_at,
    "vet",
  );
}

/** Actualiza un ítem del calendario (p. ej. aplicar la dosis programada). */
export async function updatePreventiveItemByVet(
  token: string,
  itemId: string,
  data: {
    name: string;
    last_applied_at?: string | null;
    next_due_at?: string | null;
  },
): Promise<PetPreventiveItem | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE pet_preventive_items i
    SET
      name = ${data.name.trim()},
      last_applied_at = ${data.last_applied_at || null}::date,
      next_due_at = ${data.next_due_at || null}::date
    FROM vet_access_tokens t
    INNER JOIN qr_profiles p ON p.id = t.pet_id
    WHERE i.id = ${itemId}::uuid
      AND i.pet_id = t.pet_id
      AND t.token = ${token}::uuid
      AND t.expires_at > NOW()
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    RETURNING
      i.id, i.pet_id, i.kind, i.name,
      i.last_applied_at::text AS last_applied_at,
      i.next_due_at::text AS next_due_at,
      i.notes, i.created_at, i.updated_at
  `;
  return withDose(
    rows[0] as Record<string, unknown> | undefined,
    data.last_applied_at,
    "vet",
  );
}

/** El veterinario marca como aplicado hoy un ítem que ya estaba en la libreta. */
export async function applyPreventiveDoseByVet(
  token: string,
  itemId: string,
  data: { applied_at: string; next_due_at: string | null },
): Promise<PetPreventiveItem | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT i.last_applied_at::text AS last_applied_at
    FROM pet_preventive_items i
    INNER JOIN vet_access_tokens t ON t.pet_id = i.pet_id
    INNER JOIN qr_profiles p ON p.id = i.pet_id
    WHERE i.id = ${itemId}::uuid
      AND t.token = ${token}::uuid
      AND t.expires_at > NOW()
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    LIMIT 1
  `;
  const current = rows[0] as { last_applied_at: string | null } | undefined;
  if (!current) return null;

  await recordDose(itemId, data.applied_at, "vet");
  if (!current.last_applied_at || data.applied_at >= current.last_applied_at) {
    await sql`
      UPDATE pet_preventive_items
      SET next_due_at = ${data.next_due_at}::date
      WHERE id = ${itemId}::uuid
    `;
  }
  await syncLastApplied(itemId);
  return getPreventiveItem(itemId);
}

export async function getVisitAttachmentForTutor(
  petId: string,
  tutorId: string,
  attachmentId: string,
): Promise<{
  filename: string;
  mime: string;
  data_b64: string;
} | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      a.filename,
      a.mime,
      encode(a.file_data, 'base64') AS data_b64
    FROM pet_vet_visit_attachments a
    INNER JOIN pet_vet_visits v ON v.id = a.visit_id
    INNER JOIN qr_profiles p ON p.id = v.pet_id
    WHERE a.id = ${attachmentId}
      AND v.pet_id = ${petId}
      AND p.tutor_id = ${tutorId}
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
    LIMIT 1
  `;
  return (
    (rows[0] as
      | { filename: string; mime: string; data_b64: string }
      | undefined) ?? null
  );
}

export async function getVisitAttachmentByVetToken(
  token: string,
  attachmentId: string,
): Promise<{
  filename: string;
  mime: string;
  data_b64: string;
} | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      a.filename,
      a.mime,
      encode(a.file_data, 'base64') AS data_b64
    FROM pet_vet_visit_attachments a
    INNER JOIN pet_vet_visits v ON v.id = a.visit_id
    INNER JOIN vet_access_tokens t ON t.pet_id = v.pet_id
    INNER JOIN qr_profiles p ON p.id = v.pet_id
    WHERE a.id = ${attachmentId}
      AND t.token = ${token}::uuid
      AND t.expires_at > NOW()
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
    LIMIT 1
  `;
  return (
    (rows[0] as
      | { filename: string; mime: string; data_b64: string }
      | undefined) ?? null
  );
}

export type PreventiveReminderKind = "upcoming" | "due";

export type PreventiveReminderCandidate = {
  itemId: string;
  petId: string;
  tutorId: string;
  petName: string;
  kind: PreventiveKind;
  name: string;
  nextDueAt: string;
  reminderKind: PreventiveReminderKind;
  daysUntilDue: number;
};

let preventiveReminderColumnsReady = false;
let preventiveCheckupKindReady = false;

/** Aplica la migración de columnas de recordatorio si aún no está en la DB. */
export async function ensurePreventiveReminderColumns(): Promise<void> {
  if (preventiveReminderColumnsReady) return;
  const sql = getSql();
  await sql`
    ALTER TABLE pet_preventive_items
      ADD COLUMN IF NOT EXISTS reminder_3d_sent_for DATE,
      ADD COLUMN IF NOT EXISTS reminder_due_sent_for DATE
  `;
  preventiveReminderColumnsReady = true;
}

/** Permite kind = checkup (cita/control) si la migración aún no corrió. */
export async function ensurePreventiveCheckupKind(): Promise<void> {
  if (preventiveCheckupKindReady) return;
  const sql = getSql();
  await sql`
    ALTER TABLE pet_preventive_items
      DROP CONSTRAINT IF EXISTS pet_preventive_items_kind_check
  `;
  await sql`
    ALTER TABLE pet_preventive_items
      ADD CONSTRAINT pet_preventive_items_kind_check
      CHECK (kind IN ('vaccine', 'deworming', 'checkup'))
  `;
  preventiveCheckupKindReady = true;
}

/**
 * Vacunas/desparasitaciones que necesitan aviso push:
 * - upcoming: vence en 1–3 días (una sola vez por next_due_at)
 * - due: vence hoy o venció ayer (ventana por si el cron falla un día)
 */
export async function listPreventiveRemindersDue(): Promise<
  PreventiveReminderCandidate[]
> {
  await ensurePreventiveReminderColumns();
  await ensurePreventiveCheckupKind();
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    WITH today AS (
      SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS d
    )
    SELECT
      i.id AS item_id,
      i.pet_id,
      p.tutor_id,
      p.beneficiary_name AS pet_name,
      i.kind,
      i.name,
      i.next_due_at::text AS next_due_at,
      CASE
        WHEN i.next_due_at <= (SELECT d FROM today)
          AND i.next_due_at >= (SELECT d FROM today) - 1
          AND i.reminder_due_sent_for IS DISTINCT FROM i.next_due_at
        THEN 'due'
        WHEN i.next_due_at > (SELECT d FROM today)
          AND i.next_due_at <= (SELECT d FROM today) + 3
          AND i.reminder_3d_sent_for IS DISTINCT FROM i.next_due_at
        THEN 'upcoming'
        ELSE NULL
      END AS reminder_kind,
      (i.next_due_at - (SELECT d FROM today))::int AS days_until_due
    FROM pet_preventive_items i
    INNER JOIN qr_profiles p ON p.id = i.pet_id
    WHERE i.next_due_at IS NOT NULL
      AND p.profile_type = 'pet'
      AND profile_pro_active(p.id)
      AND p.is_active = TRUE
      AND (
        (
          i.next_due_at <= (SELECT d FROM today)
          AND i.next_due_at >= (SELECT d FROM today) - 1
          AND i.reminder_due_sent_for IS DISTINCT FROM i.next_due_at
        )
        OR (
          i.next_due_at > (SELECT d FROM today)
          AND i.next_due_at <= (SELECT d FROM today) + 3
          AND i.reminder_3d_sent_for IS DISTINCT FROM i.next_due_at
        )
      )
    ORDER BY i.next_due_at ASC, i.name ASC
  `;

  return (rows as Record<string, unknown>[])
    .filter((row) => row.reminder_kind === "upcoming" || row.reminder_kind === "due")
    .map((row) => ({
      itemId: String(row.item_id),
      petId: String(row.pet_id),
      tutorId: String(row.tutor_id),
      petName: String(row.pet_name),
      kind: row.kind as PreventiveKind,
      name: String(row.name),
      nextDueAt: String(row.next_due_at),
      reminderKind: row.reminder_kind as PreventiveReminderKind,
      daysUntilDue: Number(row.days_until_due),
    }));
}

export async function markPreventiveReminderSent(
  itemId: string,
  reminderKind: PreventiveReminderKind,
  nextDueAt: string,
): Promise<void> {
  await ensurePreventiveReminderColumns();
  const sql = getSql();
  if (reminderKind === "due") {
    await sql`
      UPDATE pet_preventive_items
      SET reminder_due_sent_for = ${nextDueAt}::date
      WHERE id = ${itemId}::uuid
        AND next_due_at = ${nextDueAt}::date
    `;
    return;
  }
  await sql`
    UPDATE pet_preventive_items
    SET reminder_3d_sent_for = ${nextDueAt}::date
    WHERE id = ${itemId}::uuid
      AND next_due_at = ${nextDueAt}::date
  `;
}
