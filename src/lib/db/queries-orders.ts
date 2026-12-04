import { randomBytes } from "node:crypto";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { findStoreProductById } from "@/lib/db/queries-store";
import { openSecret, sealSecret } from "@/lib/security/secret-box";
import {
  MAX_ITEM_QUANTITY,
  computeOrderTotals,
  knownShippingCents,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/lib/store/checkout";
import { PAID_ORDER_STATUSES, type StoreOrderStatus } from "@/lib/store/product-types";
import { formatStorePriceForOrder, resolveStoreProductPricing } from "@/lib/store/store-pricing";

export type StoreOrderItemRow = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price_label: string;
  unit_price_cents: number | null;
};

export type StoreOrderRow = {
  id: string;
  order_number: number;
  public_token: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string | null;
  customer_notes: string | null;
  status: StoreOrderStatus;
  delivery_method: DeliveryMethod | null;
  payment_method: PaymentMethod | null;
  subtotal_cents: number | null;
  discount_cents: number;
  shipping_cents: number | null;
  total_cents: number | null;
  paid_at: string | null;
  mp_payment_id: string | null;
  created_at: string;
  user_email: string | null;
  items: StoreOrderItemRow[];
};

/** Error con un mensaje que se le puede mostrar a quien compra. */
export class OrderError extends Error {}

type OrderFilter = { id?: string; token?: string; limit?: number };

async function selectOrders({ id, token, limit = 100 }: OrderFilter): Promise<StoreOrderRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      o.id, o.order_number, o.public_token, o.customer_name, o.customer_email, o.customer_phone,
      o.shipping_address, o.customer_notes, o.status, o.delivery_method, o.payment_method,
      o.subtotal_cents, o.discount_cents, o.shipping_cents, o.total_cents, o.paid_at,
      o.mp_payment_id, o.created_at, u.email AS user_email,
      COALESCE((
        SELECT json_agg(json_build_object(
          'id', i.id, 'product_name', i.product_name, 'quantity', i.quantity,
          'unit_price_label', i.unit_price_label, 'unit_price_cents', i.unit_price_cents
        ) ORDER BY i.created_at, i.product_name)
        FROM store_order_items i WHERE i.order_id = o.id
      ), '[]'::json) AS items
    FROM store_orders o
    LEFT JOIN users u ON u.id = o.user_id
    WHERE (${id ?? null}::uuid IS NULL OR o.id = ${id ?? null}::uuid)
      AND (${token ?? null}::text IS NULL OR o.public_token = ${token ?? null}::text)
    ORDER BY o.created_at DESC
    LIMIT ${limit}
  `;
  return rows as StoreOrderRow[];
}

export function listStoreOrders(limit = 100) {
  return selectOrders({ limit });
}

export async function findStoreOrderById(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await selectOrders({ id, limit: 1 }))[0] ?? null;
}

export async function findStoreOrderByToken(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  return (await selectOrders({ token, limit: 1 }))[0] ?? null;
}

export async function createStoreOrder(input: {
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string | null;
  notes: string | null;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  transferDiscountPercent: number;
  items: { productId: string; quantity: number }[];
}): Promise<StoreOrderRow> {
  await ensureDeferredMigrations();

  const quantities = new Map<string, number>();
  for (const item of input.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  const lines = [];
  let subtotalCents = 0;
  for (const [productId, quantity] of quantities) {
    if (quantity > MAX_ITEM_QUANTITY) {
      throw new OrderError(`Podés pedir hasta ${MAX_ITEM_QUANTITY} unidades de cada producto.`);
    }
    const product = /^[0-9a-f-]{36}$/i.test(productId) ? await findStoreProductById(productId) : null;
    if (!product || !product.is_active) {
      throw new OrderError("Uno de los productos ya no está disponible. Revisá el carrito.");
    }
    const { saleCents } = resolveStoreProductPricing(product);
    if (saleCents == null) {
      throw new OrderError(`«${product.name}» no tiene precio publicado: consultanos por WhatsApp.`);
    }
    subtotalCents += saleCents * quantity;
    lines.push({
      product_id: product.id,
      product_name: product.name,
      product_type: product.product_type,
      quantity,
      unit_price_label: formatStorePriceForOrder(product),
      unit_price_cents: saleCents,
    });
  }

  const totals = computeOrderTotals({
    subtotalCents,
    delivery: input.delivery,
    payment: input.payment,
    transferDiscountPercent: input.transferDiscountPercent,
  });
  const status: StoreOrderStatus = totals.shippingCents == null ? "quoting" : "awaiting_payment";
  const token = randomBytes(16).toString("hex");

  const sql = getSql();
  const rows = await sql`
    WITH nuevo AS (
      INSERT INTO store_orders (
        user_id, customer_name, customer_email, customer_phone, shipping_address, customer_notes,
        status, public_token, delivery_method, payment_method,
        subtotal_cents, discount_cents, shipping_cents, total_cents
      )
      VALUES (
        ${input.userId}, ${input.customerName}, ${input.customerEmail}, ${input.customerPhone},
        ${input.address}, ${input.notes}, ${status}, ${token}, ${input.delivery}, ${input.payment},
        ${subtotalCents}, ${totals.discountCents}, ${totals.shippingCents}, ${totals.totalCents}
      )
      RETURNING id
    ), detalle AS (
      INSERT INTO store_order_items (
        order_id, product_id, product_name, product_type, quantity, unit_price_label, unit_price_cents
      )
      SELECT nuevo.id, x.product_id, x.product_name, x.product_type, x.quantity, x.unit_price_label, x.unit_price_cents
      FROM nuevo, jsonb_to_recordset(${JSON.stringify(lines)}::jsonb) AS x(
        product_id uuid, product_name text, product_type text, quantity int,
        unit_price_label text, unit_price_cents int
      )
    )
    SELECT id FROM nuevo
  `;
  const order = await findStoreOrderById((rows[0] as { id: string }).id);
  if (!order) throw new Error("Error al crear pedido");
  return order;
}

/** Un pedido cobrado aparece en Ventas; si deja de estar cobrado, se quita. */
async function syncOrderSales(orderId: string, status: StoreOrderStatus) {
  const sql = getSql();
  if (!PAID_ORDER_STATUSES.includes(status)) {
    await sql`DELETE FROM manual_sales WHERE order_id = ${orderId}`;
    await sql`UPDATE store_orders SET paid_at = NULL WHERE id = ${orderId}`;
    return;
  }
  await sql`UPDATE store_orders SET paid_at = COALESCE(paid_at, NOW()) WHERE id = ${orderId}`;
  await sql`
    INSERT INTO manual_sales (customer_name, product_name, unit_price_cents, quantity, order_id)
    SELECT
      left(o.customer_name, 120), left(i.product_name, 160),
      ROUND(i.unit_price_cents * CASE
        WHEN o.subtotal_cents > 0 THEN (o.subtotal_cents - o.discount_cents)::numeric / o.subtotal_cents
        ELSE 1
      END),
      i.quantity, o.id
    FROM store_orders o
    JOIN store_order_items i ON i.order_id = o.id
    WHERE o.id = ${orderId}
      AND i.unit_price_cents IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM manual_sales s WHERE s.order_id = o.id)
  `;
}

export async function updateStoreOrderStatus(id: string, status: StoreOrderStatus) {
  const current = await findStoreOrderById(id);
  if (!current) return null;
  const needsTotal = status === "awaiting_payment" || PAID_ORDER_STATUSES.includes(status);
  if (needsTotal && current.subtotal_cents != null && current.shipping_cents == null) {
    throw new OrderError("Primero cargá el costo de envío (puede ser 0).");
  }
  const sql = getSql();
  await sql`UPDATE store_orders SET status = ${status}, updated_at = NOW() WHERE id = ${id}`;
  await syncOrderSales(id, status);
  return findStoreOrderById(id);
}

function applyKnownShippingRules(current: StoreOrderRow, shippingCents: number): number {
  const known = knownShippingCents(
    current.delivery_method as DeliveryMethod,
    current.subtotal_cents ?? 0,
  );
  return known === 0 ? 0 : shippingCents;
}

/** Carga el costo de envío y deja el pedido listo para pagar. */
export async function quoteStoreOrderShipping(id: string, shippingCents: number) {
  const current = await findStoreOrderById(id);
  if (!current) return null;

  shippingCents = applyKnownShippingRules(current, shippingCents);

  const sql = getSql();
  const rows = await sql`
    UPDATE store_orders
    SET shipping_cents = ${shippingCents},
        total_cents = subtotal_cents - discount_cents + ${shippingCents},
        status = 'awaiting_payment',
        updated_at = NOW()
    WHERE id = ${id} AND subtotal_cents IS NOT NULL AND status IN ('quoting', 'awaiting_payment')
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new OrderError("Solo se puede cotizar un pedido que todavía no está pagado.");
  }
  return findStoreOrderById(id);
}

/** Recalcula envío y total en pedidos abiertos (p. ej. corregir envío gratis en CABA). */
export async function updateStoreOrderShippingCents(id: string, shippingCents: number) {
  const current = await findStoreOrderById(id);
  if (!current || current.subtotal_cents == null) return null;

  shippingCents = applyKnownShippingRules(current, shippingCents);

  const sql = getSql();
  const rows = await sql`
    UPDATE store_orders
    SET shipping_cents = ${shippingCents},
        total_cents = subtotal_cents - discount_cents + ${shippingCents},
        updated_at = NOW()
    WHERE id = ${id}
      AND subtotal_cents IS NOT NULL
      AND status IN ('quoting', 'awaiting_payment', 'paid', 'preparing')
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new OrderError("No se pudo actualizar el envío de este pedido.");
  }
  return findStoreOrderById(id);
}

/**
 * Registra un pago aprobado por Mercado Pago. Devuelve el pedido solo la primera vez
 * que pasa a pagado, para avisar una única vez.
 */
export async function markStoreOrderPaidByMercadoPago(id: string, paymentId: string, paidCents: number) {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE store_orders
    SET status = 'paid', mp_payment_id = ${paymentId}, updated_at = NOW()
    WHERE id = ${id} AND status = 'awaiting_payment' AND total_cents <= ${paidCents}
    RETURNING id
  `;
  if (rows.length === 0) {
    // Pago de un pedido cancelado o con otro importe: queda anotado para revisarlo a mano.
    await sql`UPDATE store_orders SET mp_payment_id = ${paymentId} WHERE id = ${id} AND mp_payment_id IS NULL`;
    return null;
  }
  await syncOrderSales(id, "paid");
  return findStoreOrderById(id);
}

export async function countOrdersToAttend(): Promise<number> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      (SELECT COUNT(*) FROM store_orders WHERE status IN ('quoting', 'pending', 'awaiting_payment', 'paid', 'preparing'))
      + (SELECT COUNT(*) FROM store_withdrawals WHERE NOT resolved) AS count
  `;
  return Number((rows[0] as { count: string | number }).count);
}

export type StoreSettings = {
  transfer_alias: string;
  transfer_cbu: string;
  transfer_holder: string;
  transfer_discount_percent: number;
  mp_enabled: boolean;
  mp_token_hint: string | null;
};

async function readSettingsRow() {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`SELECT * FROM store_settings WHERE id = 1`;
  return rows[0] as StoreSettings & { mp_token_encrypted: string | null };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const { transfer_alias, transfer_cbu, transfer_holder, transfer_discount_percent, mp_enabled, mp_token_hint } =
    await readSettingsRow();
  return { transfer_alias, transfer_cbu, transfer_holder, transfer_discount_percent, mp_enabled, mp_token_hint };
}

/** Token de Mercado Pago, solo si el cobro está activado. */
export async function getMercadoPagoToken(): Promise<string | null> {
  const row = await readSettingsRow();
  if (!row.mp_enabled || !row.mp_token_encrypted) return null;
  return openSecret(row.mp_token_encrypted);
}

export async function saveStoreSettings(input: {
  transferAlias: string;
  transferCbu: string;
  transferHolder: string;
  discountPercent: number;
  mpEnabled: boolean;
  /** `undefined` conserva el actual, `null` lo borra. */
  mpToken: string | null | undefined;
}): Promise<StoreSettings> {
  const row = await readSettingsRow();
  const encrypted =
    input.mpToken === undefined ? row.mp_token_encrypted : input.mpToken && sealSecret(input.mpToken);
  const hint =
    input.mpToken === undefined ? row.mp_token_hint : input.mpToken && input.mpToken.slice(-4);
  if (input.mpEnabled && !encrypted) {
    throw new OrderError("Para activar Mercado Pago primero cargá el Access Token.");
  }
  const sql = getSql();
  await sql`
    UPDATE store_settings
    SET transfer_alias = ${input.transferAlias},
        transfer_cbu = ${input.transferCbu},
        transfer_holder = ${input.transferHolder},
        transfer_discount_percent = ${input.discountPercent},
        mp_enabled = ${input.mpEnabled},
        mp_token_encrypted = ${encrypted},
        mp_token_hint = ${hint},
        updated_at = NOW()
    WHERE id = 1
  `;
  return getStoreSettings();
}

export type WithdrawalRow = {
  id: string;
  code: string;
  customer_name: string;
  customer_email: string;
  order_reference: string;
  message: string;
  resolved: boolean;
  created_at: string;
};

export async function createWithdrawal(input: {
  name: string;
  email: string;
  orderReference: string;
  message: string;
}): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const code = `ARR-${randomBytes(4).toString("hex").toUpperCase()}`;
  await sql`
    INSERT INTO store_withdrawals (code, customer_name, customer_email, order_reference, message)
    VALUES (${code}, ${input.name}, ${input.email}, ${input.orderReference}, ${input.message})
  `;
  return code;
}

export async function listWithdrawals(limit = 100): Promise<WithdrawalRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  return (await sql`
    SELECT id, code, customer_name, customer_email, order_reference, message, resolved, created_at
    FROM store_withdrawals ORDER BY resolved, created_at DESC LIMIT ${limit}
  `) as WithdrawalRow[];
}

export async function setWithdrawalResolved(id: string, resolved: boolean): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`UPDATE store_withdrawals SET resolved = ${resolved} WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}
