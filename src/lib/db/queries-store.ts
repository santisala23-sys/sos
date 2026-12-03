import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { slugify } from "@/lib/utils/slug";
import type { StoreProductType } from "@/lib/store/product-types";

export type StoreProductRow = {
  id: string;
  name: string;
  slug: string;
  product_type: StoreProductType;
  description: string;
  price_cents: number | null;
  price_label: string;
  discount_percent: number;
  /** Precio de los productos sueltos, para mostrar tachado en los combos. */
  compare_price_cents?: number | null;
  image_url: string | null;
  gallery_urls: string[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

function isMissingStoreProductColumnError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes("gallery_urls") ||
    msg.includes("discount_percent") ||
    msg.includes("compare_price_cents") ||
    msg.includes("does not exist")
  );
}

function normalizeStoreProductRow(row: Record<string, unknown>): StoreProductRow {
  const gallery = row.gallery_urls;
  let gallery_urls: string[] = [];
  if (Array.isArray(gallery)) {
    gallery_urls = gallery.filter((u): u is string => typeof u === "string");
  }

  const discount =
    typeof row.discount_percent === "number" && Number.isFinite(row.discount_percent)
      ? row.discount_percent
      : 0;

  return { ...row, gallery_urls, discount_percent: discount } as StoreProductRow;
}

async function selectStoreProducts(
  options: { activeOnly?: boolean; id?: string },
): Promise<StoreProductRow[]> {
  try {
    await ensureDeferredMigrations();
  } catch (error) {
    console.error("[store] migraciones pendientes", error);
  }
  const sql = getSql();

  const runModern = async () => {
    if (options.id) {
      return sql`
        SELECT
          id, name, slug, product_type, description, price_cents, price_label,
          image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active, created_at, updated_at
        FROM store_products
        WHERE id = ${options.id}
        LIMIT 1
      `;
    }
    if (options.activeOnly) {
      return sql`
        SELECT
          id, name, slug, product_type, description, price_cents, price_label,
          image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active, created_at, updated_at
        FROM store_products
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, name ASC
      `;
    }
    return sql`
      SELECT
        id, name, slug, product_type, description, price_cents, price_label,
        image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active, created_at, updated_at
      FROM store_products
      ORDER BY sort_order ASC, name ASC
    `;
  };

  const runLegacy = async () => {
    if (options.id) {
      return sql`
        SELECT
          id, name, slug, product_type, description, price_cents, price_label,
          image_url, sort_order, is_active, created_at, updated_at
        FROM store_products
        WHERE id = ${options.id}
        LIMIT 1
      `;
    }
    if (options.activeOnly) {
      return sql`
        SELECT
          id, name, slug, product_type, description, price_cents, price_label,
          image_url, sort_order, is_active, created_at, updated_at
        FROM store_products
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, name ASC
      `;
    }
    return sql`
      SELECT
        id, name, slug, product_type, description, price_cents, price_label,
        image_url, sort_order, is_active, created_at, updated_at
      FROM store_products
      ORDER BY sort_order ASC, name ASC
    `;
  };

  try {
    const rows = await runModern();
    return (rows as Record<string, unknown>[]).map(normalizeStoreProductRow);
  } catch (error) {
    if (!isMissingStoreProductColumnError(error)) throw error;
    const rows = await runLegacy();
    return (rows as Record<string, unknown>[]).map(normalizeStoreProductRow);
  }
}

export async function listActiveStoreProducts(): Promise<StoreProductRow[]> {
  return selectStoreProducts({ activeOnly: true });
}

export async function listAllStoreProducts(): Promise<StoreProductRow[]> {
  return selectStoreProducts({});
}

export async function findStoreProductById(
  id: string,
): Promise<StoreProductRow | null> {
  const rows = await selectStoreProducts({ id });
  return rows[0] ?? null;
}

export async function createStoreProduct(input: {
  name: string;
  product_type: StoreProductType;
  description?: string;
  price_cents?: number | null;
  price_label?: string;
  image_url?: string | null;
  gallery_urls?: string[];
  discount_percent?: number;
  compare_price_cents?: number | null;
  sort_order?: number;
  is_active?: boolean;
}): Promise<StoreProductRow> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const baseSlug = slugify(input.name) || "producto";
  let slug = baseSlug;
  let attempt = 0;

  while (attempt < 5) {
    try {
      const rows = await sql`
        INSERT INTO store_products (
          name, slug, product_type, description, price_cents, price_label,
          image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active
        )
        VALUES (
          ${input.name.trim()},
          ${slug},
          ${input.product_type},
          ${input.description?.trim() ?? ""},
          ${input.price_cents ?? null},
          ${input.price_label?.trim() || "Consultar"},
          ${input.image_url?.trim() || null},
          ${JSON.stringify(input.gallery_urls ?? [])},
          ${input.discount_percent ?? 0},
          ${input.compare_price_cents ?? null},
          ${input.sort_order ?? 0},
          ${input.is_active ?? true}
        )
        RETURNING
          id, name, slug, product_type, description, price_cents, price_label,
          image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active, created_at, updated_at
      `;
      return rows[0] as StoreProductRow;
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (!msg.includes("unique") && !msg.includes("duplicate")) throw error;
      attempt++;
      slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }
  }
  throw new Error("No se pudo generar slug único");
}

export async function updateStoreProduct(
  id: string,
  input: Partial<{
    name: string;
    product_type: StoreProductType;
    description: string;
    price_cents: number | null;
    price_label: string;
    image_url: string | null;
    gallery_urls: string[];
    discount_percent: number;
    compare_price_cents: number | null;
    sort_order: number;
    is_active: boolean;
  }>,
): Promise<StoreProductRow | null> {
  const existing = await findStoreProductById(id);
  if (!existing) return null;

  const sql = getSql();
  const rows = await sql`
    UPDATE store_products
    SET
      name = ${input.name?.trim() ?? existing.name},
      product_type = ${input.product_type ?? existing.product_type},
      description = ${input.description !== undefined ? input.description.trim() : existing.description},
      price_cents = ${input.price_cents !== undefined ? input.price_cents : existing.price_cents},
      price_label = ${input.price_label?.trim() ?? existing.price_label},
      image_url = ${input.image_url !== undefined ? input.image_url?.trim() || null : existing.image_url},
      gallery_urls = ${JSON.stringify(
        input.gallery_urls !== undefined
          ? input.gallery_urls
          : existing.gallery_urls ?? [],
      )},
      discount_percent = ${input.discount_percent ?? existing.discount_percent},
      compare_price_cents = ${input.compare_price_cents !== undefined ? input.compare_price_cents : existing.compare_price_cents ?? null},
      sort_order = ${input.sort_order ?? existing.sort_order},
      is_active = ${input.is_active ?? existing.is_active},
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING
      id, name, slug, product_type, description, price_cents, price_label,
      image_url, gallery_urls, discount_percent, compare_price_cents, sort_order, is_active, created_at, updated_at
  `;
  return (rows[0] as StoreProductRow | undefined) ?? null;
}

export async function deleteStoreProduct(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM store_products WHERE id = ${id} RETURNING id
  `;
  return rows.length > 0;
}
