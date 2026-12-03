import type { Metadata } from "next";
import { ServiceLanding } from "@/components/landing/ServiceLanding";
import { listActiveStoreProducts } from "@/lib/db/queries-store";
import { SERVICES } from "@/lib/marketing/services";
import { pickPersonaStoreProducts } from "@/lib/store/persona-products";

const service = SERVICES.personas;

export const metadata: Metadata = {
  title: service.title,
  description: service.heroSupport,
};

// Precios y productos salen de la base en cada visita.
export const dynamic = "force-dynamic";

export default async function PersonasServicePage() {
  let products = pickPersonaStoreProducts([]);
  try {
    products = pickPersonaStoreProducts(await listActiveStoreProducts());
  } catch {
    // Sin base disponible se muestra el catálogo de respaldo.
  }

  return (
    <ServiceLanding
      service={service}
      products={products}
    />
  );
}
