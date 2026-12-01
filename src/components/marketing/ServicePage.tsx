import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { ProPlanPricingNote } from "@/components/marketing/ProPlanPricingNote";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { ServiceHeroMedia } from "@/components/marketing/ServiceHeroMedia";
import { Button } from "@/components/ui/Button";
import type { ServiceContent, ServiceSlug } from "@/lib/marketing/services";
import { cn } from "@/lib/utils/cn";

type ServicePageProps = {
  service: ServiceContent;
  bookletSlot?: ReactNode;
  /** Productos de tienda, arriba de otros casos de uso. Si está, no se muestra el cierre. */
  productSlot?: ReactNode;
};

const STEP_ACCENT: Record<
  ServiceSlug,
  { badge: string; line: string; glow: string }
> = {
  personas: {
    badge: "bg-gradient-to-br from-rose-500 to-orange-600 shadow-rose-500/30",
    line: "from-rose-200 via-orange-100 to-transparent",
    glow: "from-rose-100/80",
  },
  mascotas: {
    badge: "bg-gradient-to-br from-teal-500 to-emerald-600 shadow-teal-500/30",
    line: "from-teal-200 via-emerald-100 to-transparent",
    glow: "from-emerald-100/70",
  },
};

export function ServicePage({
  service,
  bookletSlot,
  productSlot,
}: ServicePageProps) {
  const heroSlides =
    service.serviceHeroSlides && service.serviceHeroSlides.length > 0
      ? service.serviceHeroSlides
      : service.heroSlides && service.heroSlides.length > 0
        ? service.heroSlides
        : [{ src: service.heroImage, alt: service.heroImageAlt }];

  const accent = STEP_ACCENT[service.slug];

  return (
    <>
      <MarketingNavbar variant="subpage" activeService={service.slug} />

      <main>
        {/* Hero full-bleed */}
        <section className="relative min-h-[78vh] overflow-hidden">
          <ServiceHeroMedia slides={heroSlides} quality={92} />
          <div
            className="absolute inset-0 bg-gradient-to-t from-neutral-950/88 via-neutral-950/25 to-transparent"
            aria-hidden
          />

          <div className="relative mx-auto flex min-h-[78vh] max-w-[88rem] flex-col justify-end px-4 pb-16 pt-28 sm:px-6 sm:pb-20 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/85">
              SOSme · {service.eyebrow}
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {service.heroHeadline}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">
              {service.heroSupport}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register">
                <Button
                  size="lg"
                  className="gap-2 bg-white px-8 text-neutral-900 shadow-xl hover:bg-white/95"
                >
                  Empezar
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </Button>
              </Link>
              <Link href="/#catalogo">
                <Button
                  size="lg"
                  variant="secondary"
                  className="border-white/35 bg-white/15 px-8 text-white hover:bg-white/25"
                >
                  Ver productos
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {service.steps && service.steps.length > 0 ? (
          <section className="relative overflow-hidden px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
            <div
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-b via-white to-white",
                accent.glow,
              )}
              aria-hidden
            />
            <div className="relative mx-auto max-w-[88rem]">
              <SectionHeading eyebrow="Cómo funciona" title="Del perfil al aviso" />
              <ol className="mt-14 grid gap-6 lg:grid-cols-3 lg:gap-8">
                {service.steps.map((step, index) => (
                  <li key={step.title}>
                    <article className="flex h-full gap-5 rounded-[1.75rem] border border-white/80 bg-white/95 p-6 shadow-lg shadow-violet-500/8 ring-1 ring-violet-100/80 backdrop-blur-sm sm:p-8 lg:flex-col lg:gap-0">
                      <div
                        className={cn(
                          "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-black text-white shadow-lg",
                          accent.badge,
                        )}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <div className="lg:mt-6">
                        <h2 className="text-xl font-bold tracking-tight text-neutral-900 sm:text-[1.35rem]">
                          {step.title}
                        </h2>
                        <p className="mt-3 text-base leading-relaxed text-neutral-600">
                          {step.text}
                        </p>
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}

        {/* Features */}
        <section className="bg-neutral-50/90 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-[88rem]">
            <SectionHeading
              eyebrow="Qué incluye"
              title={service.featuresTitle}
            />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:gap-6">
              {service.features.map(({ icon: Icon, title, text }) => (
                <article
                  key={title}
                  className="group relative overflow-hidden rounded-[1.75rem] border border-neutral-200/80 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-500/10 sm:p-8"
                >
                  <div
                    className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-violet-100/80 to-transparent opacity-0 transition group-hover:opacity-100"
                    aria-hidden
                  />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25">
                    <Icon className="h-6 w-6" aria-hidden />
                  </div>
                  <h2 className="relative mt-5 text-xl font-bold text-neutral-900">
                    {title}
                  </h2>
                  <p className="relative mt-2 leading-relaxed text-neutral-600">
                    {text}
                  </p>
                </article>
              ))}
            </div>

            {service.share ? (
              <div className="mt-12 rounded-[2rem] border border-violet-100 bg-gradient-to-br from-violet-50 to-white px-6 py-10 shadow-lg shadow-violet-500/5 sm:px-12">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-600">
                  {service.share.eyebrow}
                </p>
                <h2 className="mt-3 max-w-3xl text-2xl font-black tracking-tight text-neutral-900 sm:text-3xl">
                  {service.share.title}
                </h2>
                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-neutral-600">
                  {service.share.text}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Scenarios */}
        <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-[88rem]">
            <SectionHeading
              eyebrow="Para qué sirve"
              title={service.scenariosTitle}
            />
            <ul className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2">
              {service.scenarios.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-4 rounded-2xl border border-violet-100/80 bg-gradient-to-br from-white to-violet-50/40 px-5 py-5 shadow-sm transition hover:border-violet-200 hover:shadow-md sm:px-6"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-md",
                      accent.badge,
                    )}
                  >
                    <Check className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="text-base font-medium leading-snug text-neutral-800">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-[88rem] px-4 pb-4 sm:px-6 lg:px-8">
          <ProPlanPricingNote compact />
        </section>

        {bookletSlot}

        {productSlot}

        {productSlot ? null : (
          <section className="mx-auto max-w-[88rem] px-4 pb-28 sm:px-6 lg:px-8">
            <div
              className={`relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br ${service.accentFrom} ${service.accentTo} px-6 py-16 text-center shadow-2xl sm:px-14`}
            >
              <h2 className="text-3xl font-black text-white sm:text-4xl">
                {service.ctaTitle}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
                {service.ctaText}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/register">
                  <Button
                    size="lg"
                    className="gap-2 bg-white px-8 text-neutral-900 hover:bg-white/95"
                  >
                    Empezar
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </Link>
                <Link href="/#catalogo">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="border-white/30 bg-white/10 px-8 text-white hover:bg-white/20"
                  >
                    Ver productos
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <MarketingFooter />
    </>
  );
}