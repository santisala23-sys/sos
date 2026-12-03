import type { Metadata } from "next";
import { HelpPageContent } from "@/components/help/HelpPageContent";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { ReportProblemButton } from "@/components/support/ReportProblemButton";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ayuda y preguntas frecuentes",
  description:
    "Preguntas frecuentes y manual del tutor SOSme: panel, QRs de emergencia, libreta sanitaria y acceso veterinario.",
};

export default async function AyudaPage() {
  const session = await getSession();

  return (
    <TemaMarca>
      <HelpPageContent loggedIn={Boolean(session)} />
      {session && <ReportProblemButton />}
      <div className="bg-petroleo pb-16 lg:pb-0">
        <HomeFooter base="/" />
      </div>
    </TemaMarca>
  );
}
