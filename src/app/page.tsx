import type { Metadata } from "next";
import { clash, pramukh } from "@/components/landing/fonts";
import { Closing, Faq, HomeFooter } from "@/components/landing/HomeClosing";
import { MobileBar } from "@/components/landing/MobileBar";
import { HomeHero } from "@/components/landing/HomeHero";
import { HomeNav } from "@/components/landing/HomeNav";
import { ForWhom, HealthBookSection, HowItWorks } from "@/components/landing/HomeSections";
import { HomeStore } from "@/components/landing/HomeStore";
import { ScrollToHashOnLoad } from "@/components/shared/ScrollToHashOnLoad";

// Precios y productos salen de la base en cada visita.
export const dynamic = "force-dynamic";

const TITLE = "SOSme: si alguien lo encuentra, te enterás vos";
const DESCRIPTION =
  "QR de emergencia para personas y mascotas. Quien lo escanea te llama o te escribe por WhatsApp, y la ubicación llega solo si la comparte.";
const OG_IMAGE = { url: "/images/landing/og-home.jpg", width: 1200, height: 630, alt: TITLE };

export const metadata: Metadata = {
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "SOSme",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};

export default function HomePage() {
  return (
    <div className={`${pramukh.variable} ${clash.variable} bg-crema font-texto text-lg text-petroleo`}>
      <ScrollToHashOnLoad />
      <HomeNav />
      <main>
        <HomeHero />
        <HowItWorks />
        <ForWhom />
        <HealthBookSection />
        <HomeStore />
        <Faq />
        <Closing />
      </main>
      <div className="bg-petroleo pb-[140px] lg:pb-0">
        <HomeFooter />
      </div>
      <MobileBar />
    </div>
  );
}
