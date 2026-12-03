import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { clash, pramukh } from "@/components/landing/fonts";
import { Closing, HomeFooter } from "@/components/landing/HomeClosing";
import { MobileBar } from "@/components/landing/MobileBar";
import { HomeNav } from "@/components/landing/HomeNav";
import { botonContorno, botonPrimario, eyebrow, h2, lead, section, wrap } from "@/components/landing/ui";
import { ScrollToHashOnLoad } from "@/components/shared/ScrollToHashOnLoad";
import { StoreCheckout } from "@/components/store/StoreCheckout";
import type { StoreProductRow } from "@/lib/db/queries-store";
import type { ServiceContent, ServiceSlug } from "@/lib/marketing/services";
import { cn } from "@/lib/utils/cn";

const IMG = "/images/landing/nueva";

type Look = {
  /** El final del título va subrayado. */
  headline: [string, string];
  closing: [string, string];
  phone: { src: string; alt: string };
  featurePhone: { src: string; alt: string };
  scenarios: string;
  storeTitle: [string, string];
  storeText: string;
  proText: string;
};

const LOOK: Record<ServiceSlug, Look> = {
  personas: {
    headline: ["La llevan puesta. Si pasa algo,", "te enterás vos."],
    closing: ["Creá el perfil de", "quien más importa"],
    phone: { src: "perfil-persona-nombre.png", alt: "Perfil de emergencia de una persona abierto en el celular de quien escanea" },
    featurePhone: { src: "perfil-persona-contactos.png", alt: "Botones para llamar o escribir por WhatsApp a los contactos de emergencia" },
    scenarios: "bg-violeta text-crema",
    storeTitle: ["Credencial o", "sticker con QR"],
    storeText: "Para llevar el perfil encima. Agregalos al carrito y pedilos por WhatsApp.",
    proText: "El primer año viene incluido, con hasta 4 tutores. Para renovar, el Plan Pro cuesta lo mismo que el producto que compraste. Si no lo renovás, el perfil de emergencia sigue funcionando con hasta 2 tutores.",
  },
  mascotas: {
    headline: ["Si se pierde,", "te enterás vos."],
    closing: ["Activá la libreta de", "tu mascota"],
    phone: { src: "step-02-profile.png", alt: "Perfil de emergencia de una mascota abierto en el celular de quien la encontró" },
    featurePhone: { src: "step-01-location.png", alt: "Pantalla que pide compartir la ubicación" },
    scenarios: "bg-petroleo text-crema",
    storeTitle: ["Chapitas", "con QR"],
    storeText: "Para el collar. Agregalas al carrito y pedilas por WhatsApp.",
    proText: "El primer año viene incluido, con libreta sanitaria y hasta 4 tutores. Para renovar, el Plan Pro cuesta lo mismo que el producto que compraste. Si no lo renovás, el perfil de emergencia sigue funcionando con hasta 2 tutores, sin la libreta sanitaria.",
  },
};

export function ServiceLanding({
  service,
  products,
  extra,
}: {
  service: ServiceContent;
  products: StoreProductRow[];
  /** Bloque propio del servicio (la libreta, en mascotas). */
  extra?: ReactNode;
}) {
  const look = LOOK[service.slug];
  const photo = service.serviceHeroSlides?.[0] ?? { src: service.heroImage, alt: service.heroImageAlt, objectPosition: "50% 40%" };

  return (
    <div className={`${pramukh.variable} ${clash.variable} bg-crema font-texto text-lg text-petroleo`}>
      <ScrollToHashOnLoad />
      <HomeNav base="/" />
      <main>
        <div className="pb-20 pt-7 lg:pt-14">
          <div className={cn(wrap, "grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14")}>
            <div>
              <p className={cn(eyebrow, "text-violeta")}>SOSme · {service.eyebrow}</p>
              <h1 className="titulo-marca my-[22px] text-[clamp(52px,6.2vw,86px)]">
                {look.headline[0]} <span className="subrayado-marca">{look.headline[1]}</span>
              </h1>
              <p className={lead}>{service.heroSupport}</p>
              <div className="mt-8 flex flex-wrap gap-3" data-acciones-hero>
                <a href="#catalogo" className={botonPrimario}>Elegí tu QR →</a>
                <Link href="/activar" className={botonContorno}>Ya tengo uno: activarlo</Link>
              </div>
            </div>
            <div className="relative h-[400px] lg:h-[620px]">
              <div className="absolute inset-y-0 left-0 right-[70px] overflow-hidden rounded-[36px] lg:right-[90px]">
                <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 1024px) 900px, 160vw" className="object-cover" style={{ objectPosition: photo.objectPosition }} />
              </div>
              <Image src={`${IMG}/${look.phone.src}`} alt={look.phone.alt} width={429} height={900} priority className="absolute -bottom-6 right-0 h-auto w-[170px] drop-shadow-[0_30px_40px_rgba(33,80,90,.28)] lg:-bottom-[30px] lg:w-[250px]" />
            </div>
          </div>
        </div>

        {service.steps && (
          <section id="como-funciona" className={cn(section, "bg-celeste")}>
            <div className={wrap}>
              <div className="mb-[52px]">
                <p className={eyebrow}>Cómo funciona</p>
                <h2 className={h2}>Del perfil <span className="subrayado-marca">al aviso</span></h2>
              </div>
              <ol className="grid gap-6 lg:grid-cols-3">
                {service.steps.map((step, i) => (
                  <li key={step.title} className="flex flex-col gap-3 rounded-[28px] bg-crema px-7 py-[30px]">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-violeta font-titulo text-lg font-semibold text-crema" aria-hidden>{i + 1}</span>
                    <h3 className="text-[22px] font-medium leading-tight">{step.title}</h3>
                    <p className="text-[17px] font-light">{step.text}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-7 max-w-[60em] text-[15px]">
                SOSme no tiene GPS ni rastrea en tiempo real: la ubicación llega solo cuando la persona que escanea decide compartirla.
              </p>
            </div>
          </section>
        )}

        <section className={section}>
          <div className={cn(wrap, "grid items-center gap-12 lg:grid-cols-[1.4fr_.6fr]")}>
            <div>
              <p className={eyebrow}>Qué incluye</p>
              <h2 className={h2}>{service.featuresTitle}</h2>
              <ul className="mt-10 grid gap-5 sm:grid-cols-2">
                {service.features.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="rounded-[22px] border border-petroleo/10 bg-white p-6">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-violeta text-crema">
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-xl font-medium leading-tight">{title}</h3>
                    <p className="mt-2 text-[17px] font-light">{text}</p>
                  </li>
                ))}
              </ul>
              {service.share && (
                <div className="mt-6 rounded-[22px] bg-celeste p-6">
                  <p className={eyebrow}>{service.share.eyebrow}</p>
                  <h3 className="mt-3 text-xl font-medium">{service.share.title}</h3>
                  <p className="mt-2 font-light">{service.share.text}</p>
                </div>
              )}
            </div>
            <Image src={`${IMG}/${look.featurePhone.src}`} alt={look.featurePhone.alt} width={429} height={900} className="mx-auto h-auto w-[62%] max-w-[300px] drop-shadow-[0_20px_30px_rgba(33,80,90,.22)] lg:w-full" />
          </div>
        </section>

        <section className={cn(section, look.scenarios)}>
          <div className={wrap}>
            <p className={eyebrow}>Para qué sirve</p>
            <h2 className={h2}>{service.scenariosTitle}</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {service.scenarios.map((item) => (
                <li key={item} className="flex items-start gap-4 rounded-[22px] bg-crema px-6 py-5 text-petroleo">
                  <span className="mt-2 h-3 w-3 shrink-0 rounded-full bg-violeta" aria-hidden />
                  <span className="font-medium leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {extra}

        <section id="catalogo" className={section}>
          <div className={wrap}>
            <div className="mb-[52px] flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <div>
                <p className={eyebrow}>Tienda</p>
                <h2 className={h2}>{look.storeTitle[0]} <span className="subrayado-marca">{look.storeTitle[1]}</span></h2>
              </div>
              <p className={cn(lead, "lg:max-w-[28em]")}>{look.storeText}</p>
            </div>
            <StoreCheckout products={products} layout="home" />
            <div className="mt-7 flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-amarillo px-7 py-7 lg:px-[34px]">
              <p className="max-w-[46em] text-[17px]">
                <b className="mb-1 block text-xl font-medium">Primer año Pro incluido</b>
                {look.proText}
              </p>
              <Link href="/activar" className={botonContorno}>¿Ya lo tenés? Activalo</Link>
            </div>
          </div>
        </section>

        <Closing start={look.closing[0]} highlight={look.closing[1]} text={service.ctaText} />
      </main>
      <div className="bg-petroleo pb-[140px] lg:pb-0">
        <HomeFooter base="/" />
      </div>
      <MobileBar />
    </div>
  );
}
