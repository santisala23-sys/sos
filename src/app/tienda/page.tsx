import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { StoreCatalogSection } from "@/components/store/StoreCatalogSection";

export default async function TiendaPage() {
  return (
    <>
      <MarketingNavbar variant="subpage" />
      <main>
        <StoreCatalogSection />
      </main>
      <MarketingFooter />
    </>
  );
}