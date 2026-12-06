import type { Metadata } from "next";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { HelpWhatsAppButton } from "@/components/vendedor/HelpWhatsAppButton";

export const metadata: Metadata = {
  title: "Mi panel",
  robots: { index: false, follow: false },
};

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <TemaMarca>
      <header className="bg-celeste px-5 py-4">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between">
          <SosmeLogo className="h-9 w-auto text-petroleo" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-6 text-petroleo">{children}</main>
      <footer className="mx-auto w-full max-w-xl px-5 pb-10">
        <HelpWhatsAppButton />
      </footer>
    </TemaMarca>
  );
}
