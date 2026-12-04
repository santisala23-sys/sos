import type { Metadata } from "next";
import { HomeFooter } from "@/components/landing/HomeClosing";
import { HomeNav } from "@/components/landing/HomeNav";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { PersonalizacionLlavero } from "@/components/personalizacion/PersonalizacionLlavero";

export const metadata: Metadata = {
  title: "Personalizá tu llavero",
  description:
    "Probá cómo se vería el nombre o apodo de tu mascota grabado en el llavero SOSme con patita, en lugar del texto SOSme.",
};

export default function PersonalizacionPage() {
  return (
    <TemaMarca>
      <HomeNav />
      <main className="flex flex-1 flex-col">
        <PersonalizacionLlavero />
      </main>
      <div className="bg-petroleo pb-16 lg:pb-0">
        <HomeFooter base="/" />
      </div>
    </TemaMarca>
  );
}