import type { Metadata } from "next";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { HomeNav } from "@/components/landing/HomeNav";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { StoreCatalogSection } from "@/components/store/StoreCatalogSection";

export const metadata: Metadata = { title: "Tienda" };

export default async function TiendaPage() {
  return (
    <TemaMarca>
      <HomeNav base="/" comprarHref="#catalogo" />
      <main className="flex-1">
        <StoreCatalogSection />
      </main>
      <div className="bg-petroleo">
        <HomeFooter base="/" />
      </div>
    </TemaMarca>
  );
}
