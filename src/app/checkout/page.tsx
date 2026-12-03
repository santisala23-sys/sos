import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { StoreShell } from "@/components/store/StoreShell";
import { getSession } from "@/lib/auth/session";
import { getStoreSettings } from "@/lib/db/queries-orders";
import { listActiveStoreProducts } from "@/lib/db/queries-store";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [products, settings, session] = await Promise.all([
    listActiveStoreProducts(),
    getStoreSettings(),
    getSession(),
  ]);

  return (
    <StoreShell title="Finalizar compra">
      <CheckoutForm
        products={products}
        transferDiscountPercent={settings.transfer_discount_percent}
        mercadoPagoEnabled={settings.mp_enabled}
        defaultEmail={session?.email ?? ""}
      />
    </StoreShell>
  );
}
