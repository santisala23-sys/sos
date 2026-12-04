import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";

export type ManualSaleRow = {
  id: string;
  customer_name: string;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  created_at: string;
};

export type SalesSummary = {
  count: number;
  units: number;
  total_cents: number;
  month_cents: number;
};

export async function listManualSales(limit = 500): Promise<ManualSaleRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, customer_name, product_name, unit_price_cents, quantity, created_at
    FROM manual_sales
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as ManualSaleRow[];
  return rows.map((row) => ({ ...row, unit_price_cents: Number(row.unit_price_cents) }));
}

export async function getSalesSummary(): Promise<SalesSummary> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      COUNT(*) AS count,
      COALESCE(SUM(quantity), 0) AS units,
      COALESCE(SUM(unit_price_cents * quantity), 0) AS total_cents,
      COALESCE(SUM(unit_price_cents * quantity) FILTER (
        WHERE date_trunc('month', created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')
            = date_trunc('month', NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
      ), 0) AS month_cents
    FROM manual_sales
  `;
  const row = rows[0] as Record<keyof SalesSummary, string | number>;
  return {
    count: Number(row.count),
    units: Number(row.units),
    total_cents: Number(row.total_cents),
    month_cents: Number(row.month_cents),
  };
}

export async function createManualSale(input: {
  customerName: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  createdBy: string | null;
}): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO manual_sales (customer_name, product_name, unit_price_cents, quantity, created_by)
    VALUES (${input.customerName}, ${input.productName}, ${input.unitPriceCents}, ${input.quantity}, ${input.createdBy})
    RETURNING id
  `;
  return (rows[0] as { id: string }).id;
}

export async function deleteManualSale(id: string): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`DELETE FROM manual_sales WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function updateManualSale(
  id: string,
  input: {
    customerName: string;
    productName: string;
    unitPriceCents: number;
    quantity: number;
  },
): Promise<ManualSaleRow | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE manual_sales
    SET
      customer_name = ${input.customerName},
      product_name = ${input.productName},
      unit_price_cents = ${input.unitPriceCents},
      quantity = ${input.quantity}
    WHERE id = ${id}
    RETURNING id, customer_name, product_name, unit_price_cents, quantity, created_at
  `;
  if (rows.length === 0) return null;
  const row = rows[0] as ManualSaleRow;
  return { ...row, unit_price_cents: Number(row.unit_price_cents) };
}
