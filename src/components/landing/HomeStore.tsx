import Link from "next/link";
import { botonContorno, eyebrow, h2, lead, section, wrap } from "@/components/landing/ui";
import { StoreCheckout } from "@/components/store/StoreCheckout";
import { listActiveStoreProducts } from "@/lib/db/queries-store";
import { getActivateCodeHref } from "@/lib/marketing/activate-link";
import { withStoreCatalogFallback } from "@/lib/store/catalog-fallback";
import { FREE_SHIPPING_LABEL } from "@/lib/store/shipping";
import { cn } from "@/lib/utils/cn";

export async function HomeStore() {
  let products: Awaited<ReturnType<typeof listActiveStoreProducts>> = [];
  try {
    products = withStoreCatalogFallback(await listActiveStoreProducts());
  } catch {
    products = withStoreCatalogFallback([]);
  }

  return (
    <section id="catalogo" className={section}>
      <div className={wrap}>
        <div className="mb-[52px] flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className={eyebrow}>Tienda</p>
            <h2 className={h2}>Elegí <span className="subrayado-marca">tu QR</span></h2>
          </div>
          <p className={cn(lead, "lg:max-w-[28em]")}>
            Agregás al carrito y cerrás el pedido por WhatsApp. Todos incluyen el primer año del Plan Pro.
          </p>
        </div>

        <p className="mb-8 rounded-full bg-menta px-6 py-3.5 text-center text-[17px] font-medium">{FREE_SHIPPING_LABEL}</p>

        <StoreCheckout products={products} layout="home" />

        <div className="mt-7 flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-amarillo px-7 py-7 lg:px-[34px]">
          <p className="max-w-[46em] text-[17px]">
            <b className="mb-1 block text-xl font-medium">Primer año Pro incluido</b>
            Libreta sanitaria para mascotas y hasta 4 tutores que reciben los avisos. Para renovar, el
            Plan Pro cuesta lo mismo que el producto que compraste. Si no lo renovás, el perfil de
            emergencia sigue funcionando.
          </p>
          <Link href={getActivateCodeHref()} className={botonContorno}>¿Ya lo tenés? Activalo</Link>
        </div>
      </div>
    </section>
  );
}
