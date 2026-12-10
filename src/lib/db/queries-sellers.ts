import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { isUuid } from "@/lib/pet-medical";

export const SELLER_STATUSES = [
  "todo",
  "uploaded",
  "editing",
  "review",
  "ready",
  "published",
  "redo",
] as const;
export type SellerRequestStatus = (typeof SELLER_STATUSES)[number];

export type SellerRow = {
  id: string;
  name: string;
  coupon_code: string;
  access_token_hash: string;
  active: boolean;
  /** Fundadores: graban desde el panel de admin y no cobran porcentaje. */
  team: boolean;
  created_at: string;
  last_seen_at: string | null;
};

export type ContentStep = {
  id: string;
  position: number;
  title: string;
  instruction: string;
  example_drive_id: string | null;
};

export type ContentRequest = {
  id: string;
  title: string;
  intro: string;
  kind: "video" | "foto";
  suggested_date: string | null;
  created_at: string;
  steps: ContentStep[];
};

export type SellerUpload = {
  id: string;
  step_id: string;
  drive_file_id: string;
  mime: string;
  size_bytes: number | null;
  created_at: string;
  redo_note: string;
};

export type SellerRequest = {
  id: string;
  status: SellerRequestStatus;
  note: string;
  final_drive_id: string | null;
  final_caption: string;
  updated_at: string;
  request: ContentRequest;
  uploads: SellerUpload[];
};

const SELLER_COLUMNS = `id, name, coupon_code, access_token_hash, active, team, created_at, last_seen_at`;

export async function createSeller(data: {
  name: string;
  couponCode: string;
  tokenHash: string;
  team?: boolean;
}): Promise<SellerRow> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO sellers (name, coupon_code, access_token_hash, team)
    VALUES (${data.name}, ${data.couponCode}, ${data.tokenHash}, ${data.team ?? false})
    RETURNING ${sql.unsafe(SELLER_COLUMNS)}
  `;
  return rows[0] as SellerRow;
}

export async function listSellers(): Promise<
  (SellerRow & { pending: number; waiting: number; published: number })[]
> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      s.id, s.name, s.coupon_code, s.access_token_hash, s.active, s.team, s.created_at, s.last_seen_at,
      COUNT(sr.*) FILTER (WHERE sr.status IN ('todo', 'redo'))::int AS pending,
      COUNT(sr.*) FILTER (WHERE sr.status IN ('uploaded', 'editing', 'review'))::int AS waiting,
      COUNT(sr.*) FILTER (WHERE sr.status = 'published')::int AS published
    FROM sellers s
    LEFT JOIN seller_requests sr ON sr.seller_id = s.id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `;
  return rows as never;
}

export async function findActiveSellerById(id: string): Promise<SellerRow | null> {
  if (!isUuid(id)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(SELLER_COLUMNS)} FROM sellers WHERE id = ${id} AND active = TRUE LIMIT 1
  `;
  return (rows[0] as SellerRow | undefined) ?? null;
}

export async function findActiveSellerByTokenHash(hash: string): Promise<SellerRow | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(SELLER_COLUMNS)} FROM sellers
    WHERE access_token_hash = ${hash} AND active = TRUE LIMIT 1
  `;
  return (rows[0] as SellerRow | undefined) ?? null;
}

export async function touchSeller(id: string): Promise<void> {
  const sql = getSql();
  await sql`UPDATE sellers SET last_seen_at = NOW() WHERE id = ${id}`;
}

export async function updateSeller(
  id: string,
  patch: { name?: string; active?: boolean; team?: boolean; tokenHash?: string },
): Promise<SellerRow | null> {
  if (!isUuid(id)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE sellers SET
      name = COALESCE(${patch.name ?? null}, name),
      active = COALESCE(${patch.active ?? null}, active),
      team = COALESCE(${patch.team ?? null}, team),
      access_token_hash = COALESCE(${patch.tokenHash ?? null}, access_token_hash)
    WHERE id = ${id}
    RETURNING ${sql.unsafe(SELLER_COLUMNS)}
  `;
  return (rows[0] as SellerRow | undefined) ?? null;
}

/** Crea el pedido con sus cortes y se lo asigna a los vendedores elegidos. */
export async function createContentRequest(data: {
  title: string;
  intro: string;
  kind: "video" | "foto";
  suggestedDate: string | null;
  steps: { title: string; instruction: string; exampleDriveId: string | null }[];
  sellerIds: string[];
}): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const [request] = await sql`
    INSERT INTO content_requests (title, intro, kind, suggested_date)
    VALUES (${data.title}, ${data.intro}, ${data.kind}, ${data.suggestedDate}::date)
    RETURNING id
  `;
  const requestId = request.id as string;
  for (const [index, step] of data.steps.entries()) {
    await sql`
      INSERT INTO content_request_steps (request_id, position, title, instruction, example_drive_id)
      VALUES (${requestId}, ${index + 1}, ${step.title}, ${step.instruction}, ${step.exampleDriveId})
    `;
  }
  for (const sellerId of data.sellerIds) {
    await sql`
      INSERT INTO seller_requests (request_id, seller_id) VALUES (${requestId}, ${sellerId})
      ON CONFLICT (request_id, seller_id) DO NOTHING
    `;
  }
  return requestId;
}

const REQUEST_JSON = `
  jsonb_build_object(
    'id', cr.id, 'title', cr.title, 'intro', cr.intro, 'kind', cr.kind,
    'suggested_date', to_char(cr.suggested_date, 'YYYY-MM-DD'), 'created_at', cr.created_at,
    'steps', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', st.id, 'position', st.position, 'title', st.title,
        'instruction', st.instruction, 'example_drive_id', st.example_drive_id
      ) ORDER BY st.position)
      FROM content_request_steps st WHERE st.request_id = cr.id
    ), '[]'::jsonb)
  )
`;

const UPLOADS_JSON = `
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', u.id, 'step_id', u.step_id, 'drive_file_id', u.drive_file_id,
      'mime', u.mime, 'size_bytes', u.size_bytes, 'created_at', u.created_at, 'redo_note', u.redo_note
    ) ORDER BY u.created_at)
    FROM seller_uploads u WHERE u.seller_request_id = sr.id
  ), '[]'::jsonb)
`;

/** Pedidos de un vendedor (o uno solo) con sus cortes y lo que ya subió. */
export async function listSellerRequests(
  sellerId: string,
  onlyId?: string,
): Promise<SellerRequest[]> {
  if (!isUuid(sellerId) || (onlyId && !isUuid(onlyId))) return [];
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT sr.id, sr.status, sr.note, sr.final_drive_id, sr.final_caption, sr.updated_at,
      ${sql.unsafe(REQUEST_JSON)} AS request,
      ${sql.unsafe(UPLOADS_JSON)} AS uploads
    FROM seller_requests sr
    JOIN content_requests cr ON cr.id = sr.request_id
    WHERE sr.seller_id = ${sellerId}
      AND (${onlyId ?? null}::uuid IS NULL OR sr.id = ${onlyId ?? null}::uuid)
    ORDER BY (sr.status IN ('todo', 'redo')) DESC, cr.suggested_date NULLS LAST, cr.created_at DESC
  `;
  return rows as never;
}

export type AdminContentRequest = {
  id: string;
  title: string;
  kind: "video" | "foto";
  suggested_date: string | null;
  created_at: string;
  steps: ContentStep[];
  assignments: {
    id: string;
    seller_id: string;
    seller_name: string;
    seller_coupon: string;
    seller_team: boolean;
    status: SellerRequestStatus;
    note: string;
    final_drive_id: string | null;
    final_caption: string;
    updated_at: string;
    uploads: SellerUpload[];
  }[];
};

export async function listContentRequestsForAdmin(): Promise<AdminContentRequest[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(REQUEST_JSON)} AS request,
      COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', sr.id, 'seller_id', sr.seller_id, 'seller_name', s.name, 'seller_coupon', s.coupon_code,
          'seller_team', s.team,
          'status', sr.status, 'note', sr.note, 'final_drive_id', sr.final_drive_id,
          'final_caption', sr.final_caption, 'updated_at', sr.updated_at, 'uploads', ${sql.unsafe(UPLOADS_JSON)}
        ) ORDER BY s.name)
        FROM seller_requests sr JOIN sellers s ON s.id = sr.seller_id
        WHERE sr.request_id = cr.id
      ), '[]'::jsonb) AS assignments
    FROM content_requests cr
    ORDER BY cr.created_at DESC
    LIMIT 200
  `;
  return rows.map((row) => ({
    ...(row.request as object),
    assignments: row.assignments,
  })) as never;
}

export async function saveSellerUpload(data: {
  sellerRequestId: string;
  stepId: string;
  driveFileId: string;
  mime: string;
  sizeBytes: number | null;
}): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO seller_uploads (seller_request_id, step_id, drive_file_id, mime, size_bytes)
    VALUES (${data.sellerRequestId}, ${data.stepId}, ${data.driveFileId}, ${data.mime}, ${data.sizeBytes})
    ON CONFLICT (seller_request_id, step_id)
    DO UPDATE SET drive_file_id = EXCLUDED.drive_file_id, mime = EXCLUDED.mime,
      size_bytes = EXCLUDED.size_bytes, created_at = NOW(), redo_note = ''
  `;
}

/** Cambia el estado de un pedido de un vendedor. Devuelve false si no existe o no es de ese vendedor. */
export async function setSellerRequestStatus(params: {
  id: string;
  status: SellerRequestStatus;
  note?: string;
  finalDriveId?: string;
  finalCaption?: string;
  sellerId?: string;
  onlyFrom?: SellerRequestStatus[];
}): Promise<boolean> {
  if (!isUuid(params.id)) return false;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE seller_requests SET status = ${params.status},
      note = COALESCE(${params.note ?? null}, note),
      final_drive_id = COALESCE(${params.finalDriveId ?? null}, final_drive_id),
      final_caption = COALESCE(${params.finalCaption ?? null}, final_caption),
      updated_at = NOW()
    WHERE id = ${params.id}
      AND (${params.sellerId ?? null}::uuid IS NULL OR seller_id = ${params.sellerId ?? null}::uuid)
      AND (${params.onlyFrom ?? null}::text[] IS NULL OR status = ANY(${params.onlyFrom ?? null}::text[]))
    RETURNING id
  `;
  return rows.length > 0;
}

/** El pedido pertenece al vendedor y el corte pertenece al pedido. */
export async function findSellerRequestStep(params: {
  sellerId: string;
  sellerRequestId: string;
  stepId: string;
}): Promise<{ kind: "video" | "foto"; status: SellerRequestStatus; title: string } | null> {
  if (!isUuid(params.sellerId) || !isUuid(params.sellerRequestId) || !isUuid(params.stepId)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT cr.kind, sr.status, st.title
    FROM seller_requests sr
    JOIN content_requests cr ON cr.id = sr.request_id
    JOIN content_request_steps st ON st.request_id = cr.id
    WHERE sr.id = ${params.sellerRequestId} AND sr.seller_id = ${params.sellerId}
      AND st.id = ${params.stepId}
    LIMIT 1
  `;
  return (rows[0] as { kind: "video" | "foto"; status: SellerRequestStatus; title: string } | undefined) ?? null;
}

/** Cuántos archivos subió el vendedor en un pedido, o null si el pedido no es suyo. */
export async function countSellerUploads(
  sellerId: string,
  sellerRequestId: string,
): Promise<number | null> {
  if (!isUuid(sellerId) || !isUuid(sellerRequestId)) return null;
  const sql = getSql();
  const rows = await sql`
    SELECT (SELECT COUNT(*)::int FROM seller_uploads u WHERE u.seller_request_id = sr.id) AS n
    FROM seller_requests sr
    WHERE sr.id = ${sellerRequestId} AND sr.seller_id = ${sellerId}
  `;
  return rows[0] ? Number(rows[0].n) : null;
}

/** Pieza final que el vendedor puede ver y compartir (solo si ya está lista o publicada). */
export async function findSharablePiece(
  sellerId: string,
  sellerRequestId: string,
): Promise<{ driveId: string; kind: "video" | "foto" } | null> {
  if (!isUuid(sellerId) || !isUuid(sellerRequestId)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT sr.final_drive_id, cr.kind
    FROM seller_requests sr JOIN content_requests cr ON cr.id = sr.request_id
    WHERE sr.id = ${sellerRequestId} AND sr.seller_id = ${sellerId}
      AND sr.status IN ('ready', 'published') AND sr.final_drive_id IS NOT NULL
  `;
  const row = rows[0] as { final_drive_id: string; kind: "video" | "foto" } | undefined;
  return row ? { driveId: row.final_drive_id, kind: row.kind } : null;
}

/** Marca un corte puntual para repetir. La nota del pedido junta todos los cortes marcados. */
export async function requestStepRedo(
  sellerRequestId: string,
  stepId: string,
  note: string,
): Promise<boolean> {
  if (!isUuid(sellerRequestId) || !isUuid(stepId)) return false;
  await ensureDeferredMigrations();
  const sql = getSql();
  const marked = await sql`
    UPDATE seller_uploads u SET redo_note = ${note}
    FROM seller_requests sr
    WHERE u.seller_request_id = ${sellerRequestId} AND u.step_id = ${stepId}
      AND sr.id = u.seller_request_id AND sr.status <> 'published'
    RETURNING u.id
  `;
  if (marked.length === 0) return false;
  await sql`
    UPDATE seller_requests SET status = 'redo', updated_at = NOW(), note = (
      SELECT left(string_agg('Corte ' || st.position || ': ' || u.redo_note, ' · ' ORDER BY st.position), 500)
      FROM seller_uploads u JOIN content_request_steps st ON st.id = u.step_id
      WHERE u.seller_request_id = ${sellerRequestId} AND u.redo_note <> ''
    )
    WHERE id = ${sellerRequestId}
  `;
  return true;
}

/** Lo mismo que findSellerRequestStep, para el admin que graba o sube por alguien. */
export async function findRequestStepForAdmin(params: {
  sellerRequestId: string;
  stepId: string;
}): Promise<{ kind: "video" | "foto"; status: SellerRequestStatus; coupon: string; title: string } | null> {
  if (!isUuid(params.sellerRequestId) || !isUuid(params.stepId)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT cr.kind, sr.status, s.coupon_code AS coupon, st.title
    FROM seller_requests sr
    JOIN sellers s ON s.id = sr.seller_id
    JOIN content_requests cr ON cr.id = sr.request_id
    JOIN content_request_steps st ON st.request_id = cr.id
    WHERE sr.id = ${params.sellerRequestId} AND st.id = ${params.stepId}
    LIMIT 1
  `;
  return (
    (rows[0] as { kind: "video" | "foto"; status: SellerRequestStatus; coupon: string; title: string } | undefined) ??
    null
  );
}

/** Cuando ya están todos los cortes y no queda ninguno por repetir, pasa solo a revisión. */
export async function sendToReviewIfComplete(sellerRequestId: string): Promise<void> {
  if (!isUuid(sellerRequestId)) return;
  const sql = getSql();
  await sql`
    UPDATE seller_requests sr SET status = 'uploaded', note = '', updated_at = NOW()
    WHERE sr.id = ${sellerRequestId} AND sr.status IN ('todo', 'redo')
      AND NOT EXISTS (
        SELECT 1 FROM content_request_steps st
        LEFT JOIN seller_uploads u ON u.step_id = st.id AND u.seller_request_id = sr.id
        WHERE st.request_id = sr.request_id AND (u.id IS NULL OR u.redo_note <> '')
      )
  `;
}

/** Borra el video de una persona. Si el pedido queda sin nadie, se borra también. Los archivos siguen en Drive. */
export async function deleteSellerRequest(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`DELETE FROM seller_requests WHERE id = ${id} RETURNING request_id`;
  if (rows.length === 0) return false;
  await sql`
    DELETE FROM content_requests cr
    WHERE cr.id = ${rows[0].request_id as string}
      AND NOT EXISTS (SELECT 1 FROM seller_requests sr WHERE sr.request_id = cr.id)
  `;
  return true;
}

/** Pedido sin publicar de una persona con ese título y esa cantidad de cortes, con el id de cada corte. */
export async function findOpenSellerRequest(
  sellerId: string,
  title: string,
  stepCount: number,
): Promise<{ id: string; stepIds: string[] } | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT sr.id, array_agg(st.id::text ORDER BY st.position) AS step_ids
    FROM seller_requests sr
    JOIN content_requests cr ON cr.id = sr.request_id
    JOIN content_request_steps st ON st.request_id = cr.id
    WHERE sr.seller_id = ${sellerId} AND cr.title = ${title} AND sr.status <> 'published'
    GROUP BY sr.id
    HAVING COUNT(*) = ${stepCount}
    ORDER BY MAX(sr.created_at) DESC
    LIMIT 1
  `;
  return rows[0] ? { id: rows[0].id as string, stepIds: rows[0].step_ids as string[] } : null;
}
