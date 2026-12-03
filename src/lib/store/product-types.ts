import { resolveStoreProductPricing } from "@/lib/store/store-pricing";

export type StoreProductType =
  | "collar"
  | "colgante"
  | "iman"
  | "credencial"
  | "sticker"
  | "combo"
  | "otro";

export type StoreOrderStatus =
  | "quoting"
  | "awaiting_payment"
  | "paid"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled"
  // Estados de pedidos anteriores al pago en la web.
  | "pending"
  | "contacted"
  | "confirmed";

export const STORE_PRODUCT_TYPES: {
  value: StoreProductType;
  label: string;
  icon: string;
}[] = [
  { value: "collar", label: "Collar / chapita", icon: "🐾" },
  { value: "colgante", label: "Colgante", icon: "🏷️" },
  { value: "iman", label: "Imán", icon: "🧲" },
  { value: "credencial", label: "Credencial plastificada", icon: "🪪" },
  { value: "sticker", label: "Sticker / etiqueta", icon: "📎" },
  { value: "combo", label: "Combo", icon: "🎁" },
  { value: "otro", label: "Otro", icon: "📦" },
];

export const STORE_ORDER_STATUSES: {
  value: StoreOrderStatus;
  label: string;
}[] = [
  { value: "quoting", label: "A cotizar envío" },
  { value: "awaiting_payment", label: "Esperando pago" },
  { value: "paid", label: "Pagado" },
  { value: "preparing", label: "Preparando" },
  { value: "shipped", label: "Enviado" },
  { value: "delivered", label: "Entregado" },
  { value: "cancelled", label: "Cancelado" },
  { value: "pending", label: "Pendiente (anterior)" },
  { value: "contacted", label: "Contactado (anterior)" },
  { value: "confirmed", label: "Confirmado (anterior)" },
];

/** Estados en los que el pedido ya está cobrado y cuenta como venta. */
export const PAID_ORDER_STATUSES: StoreOrderStatus[] = ["paid", "preparing", "shipped", "delivered"];

export function isStoreProductType(value: string): value is StoreProductType {
  return STORE_PRODUCT_TYPES.some((t) => t.value === value);
}

export function isStoreOrderStatus(value: string): value is StoreOrderStatus {
  return STORE_ORDER_STATUSES.some((s) => s.value === value);
}

export function getStoreProductTypeLabel(type: StoreProductType | string): string {
  return STORE_PRODUCT_TYPES.find((t) => t.value === type)?.label ?? type;
}

export function getStoreOrderStatusLabel(status: StoreOrderStatus | string): string {
  return STORE_ORDER_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export function formatStorePrice(
  priceCents: number | null | undefined,
  priceLabel: string,
  discountPercent?: number | null,
): string {
  return resolveStoreProductPricing({
    price_cents: priceCents,
    price_label: priceLabel,
    discount_percent: discountPercent,
  }).displayLabel;
}
