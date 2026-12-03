import { pramukh, clash } from "@/components/landing/fonts";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { cn } from "@/lib/utils/cn";

/** Marco de las páginas con la marca de la home: barra, contenido y pie. */
export function BrandPage({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={cn(pramukh.variable, clash.variable, "flex flex-1 flex-col bg-crema font-texto text-petroleo")}>
      {nav}
      <main className="flex-1">{children}</main>
      <div className="bg-petroleo pb-16 lg:pb-0">
        <HomeFooter base="/" />
      </div>
    </div>
  );
}
