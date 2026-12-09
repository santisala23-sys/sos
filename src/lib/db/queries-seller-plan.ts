import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { isUuid } from "@/lib/pet-medical";
import type { CmMedia } from "@/lib/cm/types";
import type { PlanShare, SellerPlan } from "@/lib/sellers/plan";

export type ShareMedia = { id: string; kind: "image" | "video" };

export type ShareItem = {
  id: string;
  day: string;
  title: string;
  caption: string;
  media: ShareMedia[];
  done: boolean;
};

/** Las placas salen de la pieza de CM, sin tocarla: se eligen por formato. */
export function pickMedia(media: CmMedia, format: PlanShare["format"]): ShareMedia[] {
  const images = (ids: string[]) => ids.map((id) => ({ id, kind: "image" as const }));
  if (format === "reel") return media.reel ? [{ id: media.reel, kind: "video" }] : [];
  if (format === "story") return media.story ? images([media.story]) : [];
  if (format === "imagenes") return images(media.images ?? []);
  if (media.images?.length) return images(media.images);
  if (media.story) return images([media.story]);
  return media.reel ? [{ id: media.reel, kind: "video" }] : [];
}

export async function importSellerPlan(plan: SellerPlan): Promise<{
  shares: number;
  records: number;
  warnings: string[];
}> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const warnings: string[] = [];
  let shares = 0;

  // El plan del mes manda: lo que se sacó del archivo deja de mostrarse para compartir.
  await sql`
    DELETE FROM seller_share_items
    WHERE month = ${plan.month} AND NOT (plan_key = ANY(${plan.shares.map((item) => item.key)}::text[]))
  `;

  for (const item of plan.shares) {
    const [piece] = (await sql`SELECT media FROM cm_pieces WHERE id = ${item.piece}`) as { media: CmMedia }[];
    if (!piece) {
      warnings.push(`«${item.title}»: la pieza ${item.piece} todavía no está en el admin de CM (sincronizá primero). Se salteó.`);
      continue;
    }
    const media = pickMedia(piece.media, item.format);
    if (media.length === 0) {
      warnings.push(`«${item.title}»: la pieza ${item.piece} no tiene archivos en Drive para ese formato. Se salteó.`);
      continue;
    }
    await sql`
      INSERT INTO seller_share_items (plan_key, month, day, title, caption, piece_id, media)
      VALUES (${item.key}, ${plan.month}, ${item.day}::date, ${item.title}, ${item.text}, ${item.piece}, ${JSON.stringify(media)}::jsonb)
      ON CONFLICT (plan_key) DO UPDATE SET
        month = EXCLUDED.month, day = EXCLUDED.day, title = EXCLUDED.title,
        caption = EXCLUDED.caption, piece_id = EXCLUDED.piece_id, media = EXCLUDED.media
    `;
    shares += 1;
  }

  for (const item of plan.records) {
    const [request] = await sql`
      INSERT INTO content_requests (plan_key, title, intro, kind, suggested_date)
      VALUES (${item.key}, ${item.title}, ${item.intro}, 'video', ${item.due}::date)
      ON CONFLICT (plan_key) DO UPDATE SET
        title = EXCLUDED.title, intro = EXCLUDED.intro, suggested_date = EXCLUDED.suggested_date
      RETURNING id
    `;
    for (const [index, step] of item.steps.entries()) {
      await sql`
        INSERT INTO content_request_steps (request_id, position, title, instruction, example_drive_id)
        VALUES (${request.id}, ${index + 1}, ${step.title}, ${step.help}, ${step.example})
        ON CONFLICT (request_id, position) DO UPDATE SET
          title = EXCLUDED.title, instruction = EXCLUDED.instruction, example_drive_id = EXCLUDED.example_drive_id
      `;
    }

    const assigned = await sql`
      INSERT INTO seller_requests (request_id, seller_id)
      SELECT ${request.id}, s.id FROM sellers s
      WHERE s.active = TRUE
        AND (${item.seller}::text IS NULL OR lower(s.name) = lower(${item.seller}))
      ON CONFLICT (request_id, seller_id) DO NOTHING
      RETURNING seller_id
    `;
    if (item.seller && assigned.length === 0) {
      const [known] = await sql`
        SELECT 1 FROM sellers WHERE active = TRUE AND lower(name) = lower(${item.seller}) LIMIT 1
      `;
      if (!known) {
        warnings.push(`«${item.title}»: no hay un vendedor activo que se llame ${item.seller}. Invitalo y volvé a cargar el plan.`);
      }
    }
  }
  return { shares, records: plan.records.length, warnings };
}

const ITEM_COLUMNS = `i.id, to_char(i.day, 'YYYY-MM-DD') AS day, i.title, i.caption, i.media`;

/** Lo que le toca compartir: de la última semana a las próximas dos, con lo ya hecho marcado. */
export async function listShareItemsForSeller(sellerId: string, today: string): Promise<ShareItem[]> {
  if (!isUuid(sellerId)) return [];
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(ITEM_COLUMNS)}, (d.seller_id IS NOT NULL) AS done
    FROM seller_share_items i
    LEFT JOIN seller_share_done d ON d.item_id = i.id AND d.seller_id = ${sellerId}
    WHERE i.day BETWEEN ${today}::date - 6 AND ${today}::date + 14
    ORDER BY i.day, i.created_at
  `;
  return rows as never;
}

/** Todo un mes, para la pantalla «Mi mes». */
export async function listShareItemsForMonth(sellerId: string, month: string): Promise<ShareItem[]> {
  if (!isUuid(sellerId) || !/^\d{4}-\d{2}$/.test(month)) return [];
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(ITEM_COLUMNS)}, (d.seller_id IS NOT NULL) AS done
    FROM seller_share_items i
    LEFT JOIN seller_share_done d ON d.item_id = i.id AND d.seller_id = ${sellerId}
    WHERE i.month = ${month}
    ORDER BY i.day, i.created_at
  `;
  return rows as never;
}

export async function findShareItem(sellerId: string, itemId: string): Promise<ShareItem | null> {
  if (!isUuid(sellerId) || !isUuid(itemId)) return null;
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(ITEM_COLUMNS)}, (d.seller_id IS NOT NULL) AS done
    FROM seller_share_items i
    LEFT JOIN seller_share_done d ON d.item_id = i.id AND d.seller_id = ${sellerId}
    WHERE i.id = ${itemId}
  `;
  return (rows[0] as ShareItem | undefined) ?? null;
}

export async function markShareDone(sellerId: string, itemId: string): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO seller_share_done (seller_id, item_id) VALUES (${sellerId}, ${itemId})
    ON CONFLICT DO NOTHING
  `;
}

export type AdminPlanOverview = {
  items: { id: string; day: string; title: string; month: string; piece_id: string | null; done: number }[];
  sellers: number;
};

export async function getPlanOverview(): Promise<AdminPlanOverview> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const items = await sql`
    SELECT i.id, to_char(i.day, 'YYYY-MM-DD') AS day, i.title, i.month, i.piece_id,
      (SELECT COUNT(*)::int FROM seller_share_done d WHERE d.item_id = i.id) AS done
    FROM seller_share_items i
    ORDER BY i.day DESC
    LIMIT 200
  `;
  const [count] = await sql`SELECT COUNT(*)::int AS n FROM sellers WHERE active = TRUE`;
  return { items: items as never, sellers: Number(count.n) };
}
