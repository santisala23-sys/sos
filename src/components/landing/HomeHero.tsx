import Image from "next/image";
import Link from "next/link";
import { VetSocialProofBanner } from "@/components/landing/VetSocialProofBanner";
import { botonContorno, botonPrimario, lead, wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

const GARANTIAS = [
  "Se abre con la cámara, sin apps",
  "Llamada o WhatsApp con un toque",
  "Ubicación solo si quien escanea la comparte",
  "Hasta 4 tutores con el Plan Pro",
];

export function HomeHero() {
  return (
    <>
      <div className="pb-20 pt-7 lg:pt-14">
        <div className={cn(wrap, "grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14")}>
          <div>
            <a href="#catalogo" className="inline-flex items-center gap-2.5 rounded-full bg-amarillo py-2 pl-2 pr-4 text-[15px] font-medium leading-snug">
              <b className="rounded-full bg-petroleo px-2.5 py-1 font-medium text-amarillo">Lanzamiento</b>
              50% off y el primer año Pro incluido
            </a>
            <VetSocialProofBanner />
            <h1 className="titulo-marca mb-[22px] mt-4 text-[clamp(52px,6.6vw,92px)]">
              Si alguien lo encuentra, <span className="subrayado-marca">te enterás vos.</span>
            </h1>
            <p className={lead}>
              Un QR en la chapita, la credencial o el casco. Quien lo escanea con la cámara ve cómo
              ayudar y te llama o te escribe por WhatsApp con un toque. Sin instalar nada.
            </p>
            <div className="mt-8 flex flex-wrap gap-3" data-acciones-hero>
              <a href="#catalogo" className={botonPrimario}>Elegí tu QR →</a>
              <Link href="/activar" className={botonContorno}>Activar mi QR</Link>
            </div>
            <p className="mt-[18px] text-[15px] opacity-75">Para personas y mascotas · Comprá online</p>
          </div>

          <div className="relative h-[400px] lg:h-[620px]">
            <div className="absolute inset-y-0 left-0 right-[70px] overflow-hidden rounded-[36px] lg:right-[90px]">
              <Image
                src="/images/landing/nueva/ia-paseo-chapita-celeste.jpg"
                alt="Perro atigrado paseando con correa roja y chapita celeste SOSme en el collar"
                fill
                priority
                sizes="(min-width: 1024px) 480px, 80vw"
                className="object-cover object-[50%_45%]"
              />
            </div>
            <div className="absolute -left-5 top-10 hidden max-w-[250px] rounded-[20px] bg-crema px-[18px] py-3.5 text-[15px] leading-snug shadow-[0_18px_40px_rgba(33,80,90,.16)] lg:block">
              <b className="block text-base font-medium">“Encontré a Bruno”</b>
              Te llega el aviso cuando quien lo encuentra comparte su ubicación.
            </div>
            <Image
              src="/images/landing/nueva/step-02-profile.png"
              alt="Perfil de emergencia de una mascota abierto en el celular de quien la encontró"
              width={429}
              height={900}
              priority
              className="absolute -bottom-6 right-0 h-auto w-[170px] drop-shadow-[0_30px_40px_rgba(33,80,90,.28)] lg:-bottom-[30px] lg:w-[250px]"
            />
          </div>
        </div>
      </div>

      <div id="que-es" className="scroll-mt-16 bg-petroleo text-crema lg:scroll-mt-[76px]">
        <ul className={cn(wrap, "flex flex-col gap-2.5 py-[22px] text-base lg:flex-row lg:flex-wrap lg:justify-between lg:gap-[18px]")}>
          {GARANTIAS.map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amarillo" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
