import type { Metadata } from "next";
import { HealthBookSection } from "@/components/landing/HomeSections";
import { ServiceLanding } from "@/components/landing/ServiceLanding";
import { listActiveStoreProducts } from "@/lib/db/queries-store";
import { SERVICES } from "@/lib/marketing/services";
import { pickMascotaStoreProducts } from "@/lib/store/mascota-products";

const service = SERVICES.mascotas;

export const metadata: Metadata = {
  title: service.title,
  description: service.heroSupport,
};

// Precios y productos salen de la base en cada visita.
export const dynamic = "force-dynamic";

const LIBRETA = [
  ["Abrís la libreta y compartís el QR", "Desde el panel ves vacunas, próximas dosis e historial. El acceso del veterinario es otro QR, distinto al de la chapita, y dura 24 horas."],
  ["El veterinario ve el historial y carga la visita", "Con el enlace temporal consulta el historial, elige el tipo de control y registra qué hizo e indicaciones para el hogar."],
  ["Te avisamos y queda guardado", "Recibís una notificación al instante. Tocás y volvés a la libreta con la visita ya cargada y verificada."],
];

export default async function MascotasServicePage() {
  let products = pickMascotaStoreProducts([]);
  try {
    products = pickMascotaStoreProducts(await listActiveStoreProducts());
  } catch {
    // Sin base disponible se muestra el catálogo de respaldo.
  }

  return (
    <ServiceLanding
      service={service}
      products={products}
      extra={
        <HealthBookSection
          intro="No es el QR de la chapita. Generás un acceso de 24 horas para que el veterinario cargue la visita."
          steps={LIBRETA}
          cta={{ label: "Activar libreta de mi mascota →", href: "/activar" }}
        />
      }
    />
  );
}
