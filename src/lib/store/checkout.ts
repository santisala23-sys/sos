import { qualifiesForFreeShipping } from "@/lib/store/shipping";

export type DeliveryMethod = "envio_caba" | "envio_resto" | "retiro_caba" | "retiro_alsina";
export type PaymentMethod = "transferencia" | "mercadopago";

export const DELIVERY_METHODS: { id: DeliveryMethod; label: string; pickup: boolean }[] = [
  { id: "envio_caba", label: "Envío en CABA", pickup: false },
  { id: "envio_resto", label: "Envío fuera de CABA", pickup: false },
  { id: "retiro_caba", label: "Retiro en CABA", pickup: true },
  { id: "retiro_alsina", label: "Retiro en Valentín Alsina", pickup: true },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  transferencia: "Transferencia",
  mercadopago: "Mercado Pago",
};

export const MAX_ITEM_QUANTITY = 99;

export function getDeliveryMethod(id: string | null | undefined) {
  return DELIVERY_METHODS.find((d) => d.id === id) ?? null;
}

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === "transferencia" || value === "mercadopago";
}

/** Costo de envío conocido al comprar. `null` significa que hay que cotizarlo. */
export function knownShippingCents(delivery: DeliveryMethod, subtotalCents: number): number | null {
  if (getDeliveryMethod(delivery)?.pickup) return 0;
  if (delivery === "envio_caba" && qualifiesForFreeShipping(subtotalCents)) return 0;
  return null;
}

export function orderQualifiesFreeCabaShipping(
  subtotalCents: number | null | undefined,
  deliveryMethod: string | null | undefined,
): boolean {
  return (
    deliveryMethod === "envio_caba" &&
    subtotalCents != null &&
    qualifiesForFreeShipping(subtotalCents)
  );
}

/** El descuento por transferencia se aplica sobre los productos, no sobre el envío. */
export function computeOrderTotals(input: {
  subtotalCents: number;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  transferDiscountPercent: number;
}) {
  const discountCents =
    input.payment === "transferencia"
      ? Math.round((input.subtotalCents * input.transferDiscountPercent) / 100)
      : 0;
  const shippingCents = knownShippingCents(input.delivery, input.subtotalCents);
  return {
    discountCents,
    shippingCents,
    totalCents: input.subtotalCents - discountCents + (shippingCents ?? 0),
  };
}

export function formatOrderNumber(orderNumber: number): string {
  return `#${String(orderNumber).padStart(4, "0")}`;
}
