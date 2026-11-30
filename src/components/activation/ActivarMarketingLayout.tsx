import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";

type ActivarMarketingLayoutProps = {
  children: React.ReactNode;
};

export function ActivarMarketingLayout({ children }: ActivarMarketingLayoutProps) {
  return (
    <>
      <MarketingNavbar variant="subpage" />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </>
  );
}