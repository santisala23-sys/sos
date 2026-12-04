"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { AddressField } from "@/components/store/AddressField";
import { campoTienda, tarjetaTienda } from "@/components/store/StoreShell";
import { botonPrimario } from "@/components/landing/ui";
import type { StoreProductRow } from "@/lib/db/queries-store";
import { useCart } from "@/lib/store/cart";
import {
  DELIVERY_METHODS,
  computeOrderTotals,
  getDeliveryMethod,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/lib/store/checkout";
import { StoreProductThumbnail } from "@/components/store/StoreProductThumbnail";
import { FREE_SHIPPING_MIN_CENTS, qualifiesForFreeShipping } from "@/lib/store/shipping";
import { formatCentsAsPesos, resolveStoreProductPricing } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";

type Props = {
  products: StoreProductRow[];
  transferDiscountPercent: number;
  mercadoPagoEnabled: boolean;
  defaultEmail: string;
};

function Opcion({
  name,
  checked,
  onChange,
  title,
  detail,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-3 rounded-2xl border-2 p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violeta",
        checked ? "border-violeta bg-celeste" : "border-petroleo/15 bg-white",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 h-4 w-4 accent-violeta" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm font-light">{detail}</span>
      </span>
    </label>
  );
}

export function CheckoutForm({ products, transferDiscountPercent, mercadoPagoEnabled, defaultEmail }: Props) {
  const { cart, ready, setQty, clear } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [delivery, setDelivery] = useState<DeliveryMethod>("envio_caba");
  const [address, setAddress] = useState("");
  const [unit, setUnit] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("transferencia");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = products.flatMap((product) => {
    const quantity = cart[product.id] ?? 0;
    const price = resolveStoreProductPricing(product).saleCents;
    return quantity > 0 && price != null ? [{ product, quantity, price }] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const totals = computeOrderTotals({ subtotalCents: subtotal, delivery, payment, transferDiscountPercent });
  const pickup = getDeliveryMethod(delivery)!.pickup;
  const toQuote = totals.shippingCents == null;

  function deliveryDetail(id: DeliveryMethod): string {
    if (getDeliveryMethod(id)!.pickup) return "Sin cargo. Coordinamos punto y horario por WhatsApp.";
    if (id === "envio_caba") {
      return qualifiesForFreeShipping(subtotal)
        ? "¡Gratis en esta compra!"
        : `A cotizar. Gratis desde ${formatCentsAsPesos(FREE_SHIPPING_MIN_CENTS)}.`;
    }
    return "A cotizar según tu localidad.";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          delivery_method: delivery,
          shipping_address: pickup ? "" : [address.trim(), unit.trim()].filter(Boolean).join(" · "),
          customer_notes: notes,
          payment_method: payment,
          items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar el pedido. Probá de nuevo.");
        setSending(false);
        return;
      }
      window.location.assign(data.checkout_url ?? `/pedido/${data.order.token}`);
      clear();
    } catch {
      setError("No hay conexión. Revisá internet y probá de nuevo.");
      setSending(false);
    }
  }

  if (sending && lines.length === 0) {
    return <p role="status" className="mt-8">Abriendo tu pedido…</p>;
  }
  if (!ready) return <p className="mt-8">Cargando tu carrito…</p>;
  if (lines.length === 0) {
    return (
      <div className={cn(tarjetaTienda, "mt-8 max-w-lg")}>
        <p>Tu carrito está vacío.</p>
        <Link href="/#catalogo" className={cn(botonPrimario, "mt-4")}>Ver productos</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid gap-5 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div className="space-y-5">
        <section className={tarjetaTienda}>
          <h2 className="text-xl font-medium">Tus datos</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium sm:col-span-2">
              Nombre y apellido
              <input required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={campoTienda} />
            </label>
            <label className="text-sm font-medium">
              Email
              <input required type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campoTienda} />
            </label>
            <label className="text-sm font-medium">
              WhatsApp
              <input required type="tel" maxLength={30} autoComplete="tel" placeholder="11 2233 4455" value={phone} onChange={(e) => setPhone(e.target.value)} className={campoTienda} />
            </label>
          </div>
        </section>

        <fieldset className={tarjetaTienda}>
          <legend className="float-left w-full text-xl font-medium">¿Cómo lo recibís?</legend>
          <div className="clear-both grid gap-2 pt-3 sm:grid-cols-2">
            {DELIVERY_METHODS.map((d) => (
              <Opcion key={d.id} name="entrega" checked={delivery === d.id} onChange={() => setDelivery(d.id)} title={d.label} detail={deliveryDetail(d.id)} />
            ))}
          </div>
          {!pickup && (
            <div className="mt-4 space-y-4">
              <AddressField zone={delivery === "envio_caba" ? "caba" : "resto"} value={address} onChange={setAddress} />
              <label className="block text-sm font-medium">
                Piso, depto o referencia <span className="font-light">(opcional)</span>
                <input maxLength={70} autoComplete="address-line2" value={unit} onChange={(e) => setUnit(e.target.value)} className={campoTienda} />
              </label>
            </div>
          )}
          <label className="mt-4 block text-sm font-medium">
            Aclaraciones <span className="font-light">(colores, horarios…)</span>
            <textarea rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={campoTienda} />
          </label>
        </fieldset>

        <fieldset className={tarjetaTienda}>
          <legend className="float-left w-full text-xl font-medium">¿Cómo pagás?</legend>
          <div className="clear-both grid gap-2 pt-3">
            <Opcion
              name="pago"
              checked={payment === "transferencia"}
              onChange={() => setPayment("transferencia")}
              title={transferDiscountPercent > 0 ? `Transferencia · ${transferDiscountPercent}% de descuento` : "Transferencia"}
              detail="Te mostramos los datos al confirmar y nos mandás el comprobante."
            />
            {mercadoPagoEnabled && (
              <Opcion
                name="pago"
                checked={payment === "mercadopago"}
                onChange={() => setPayment("mercadopago")}
                title="Mercado Pago"
                detail="Tarjeta, débito o dinero en cuenta."
              />
            )}
          </div>
        </fieldset>
      </div>

      <aside className={cn(tarjetaTienda, "lg:sticky lg:top-6")}>
        <h2 className="text-xl font-medium">Tu pedido</h2>
        <ul className="mt-3 divide-y divide-petroleo/10">
          {lines.map(({ product, quantity, price }) => (
            <li key={product.id} className="flex gap-3 py-3">
              <StoreProductThumbnail product={product} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{product.name}</p>
                <p className="text-sm">{formatCentsAsPesos(price * quantity)}</p>
                <div className="mt-1 inline-flex items-center rounded-full border border-petroleo/20">
                  <button type="button" onClick={() => setQty(product.id, quantity - 1)} className="p-2" aria-label={`Quitar uno de ${product.name}`}>
                    {quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                  </button>
                  <span className="min-w-6 text-center text-sm font-medium tabular-nums">{quantity}</span>
                  <button type="button" onClick={() => setQty(product.id, quantity + 1)} className="p-2" aria-label={`Agregar uno de ${product.name}`}>
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <dl className="space-y-1.5 border-t border-petroleo/10 pt-3 text-sm">
          <div className="flex justify-between"><dt>Productos</dt><dd>{formatCentsAsPesos(subtotal)}</dd></div>
          {totals.discountCents > 0 && (
            <div className="flex justify-between"><dt>Descuento por transferencia</dt><dd>−{formatCentsAsPesos(totals.discountCents)}</dd></div>
          )}
          <div className="flex justify-between">
            <dt>{pickup ? "Retiro" : "Envío"}</dt>
            <dd>{toQuote ? "A cotizar" : "Sin cargo"}</dd>
          </div>
          <div className="flex justify-between pt-1 text-xl font-medium">
            <dt>{toQuote ? "Total sin envío" : "Total"}</dt>
            <dd>{formatCentsAsPesos(totals.totalCents)}</dd>
          </div>
        </dl>

        {toQuote && (
          <p className="mt-3 rounded-2xl bg-celeste px-4 py-3 text-sm">
            Todavía no pagás nada: te cotizamos el envío y te avisamos el total.
          </p>
        )}
        {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

        <button type="submit" disabled={sending} className={cn(botonPrimario, "mt-4 w-full disabled:opacity-60")}>
          {sending ? "Enviando…" : "Confirmar pedido"}
        </button>
        <p className="mt-3 text-center text-xs">
          Al confirmar aceptás los <Link href="/terminos" className="underline">términos</Link> y la{" "}
          <Link href="/privacidad" className="underline">política de privacidad</Link>.
        </p>
      </aside>
    </form>
  );
}
