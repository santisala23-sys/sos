import { formatCentsAsPesos } from "@/lib/store/store-pricing";

/** Desde este total, el envío en CABA es gratis. */
export const FREE_SHIPPING_MIN_CENTS = 2_500_000;

export const FREE_SHIPPING_LABEL = `Envío gratis en CABA en compras desde ${formatCentsAsPesos(FREE_SHIPPING_MIN_CENTS)}`;

export function qualifiesForFreeShipping(totalCents: number | null): boolean {
  return totalCents != null && totalCents >= FREE_SHIPPING_MIN_CENTS;
}
