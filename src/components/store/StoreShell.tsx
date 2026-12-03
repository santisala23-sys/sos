import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

/** Marco de las pantallas de compra. */
export function StoreShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <TemaMarca>
      <div className="flex flex-1 flex-col bg-crema font-texto text-petroleo">
        <header className="bg-petroleo py-4 text-crema">
          <div className={cn(wrap, "flex items-center justify-between gap-4")}>
            <Link href="/" aria-label="Ir al inicio">
              <SosmeLogo className="h-9 w-auto" />
            </Link>
            <Link href="/#catalogo" className="inline-flex items-center gap-2 text-sm font-medium">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Volver a la tienda
            </Link>
          </div>
        </header>
        <main className={cn(wrap, "flex-1 py-8 sm:py-12")}>
          <h1 className="titulo-marca text-[clamp(34px,5vw,52px)]">{title}</h1>
          {children}
        </main>
      </div>
      <div className="bg-petroleo">
        <HomeFooter base="/" />
      </div>
    </TemaMarca>
  );
}

export const campoTienda =
  "mt-1.5 w-full rounded-2xl border border-petroleo/20 bg-white px-4 py-3 text-base text-petroleo placeholder:text-petroleo/45 focus:border-violeta focus:outline-none focus:ring-2 focus:ring-violeta/25";

export const tarjetaTienda = "rounded-[22px] border border-petroleo/10 bg-white p-5 sm:p-6";
