import { ProPlanPricingNote } from "@/components/marketing/ProPlanPricingNote";
import { UseCaseServiceBanner } from "@/components/marketing/UseCaseServiceBanner";
import { USE_CASE_CARDS } from "@/lib/marketing/services";

export function UseCasesSection() {
  return (
    <section
      id="casos"
      className="scroll-mt-32 px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[88rem]">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-black leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-[2.75rem]">
            Casos de{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 bg-clip-text text-transparent">
              uso
            </span>
          </h2>
          <p className="mt-3 text-lg font-medium leading-snug text-neutral-600 sm:text-xl">
            Para lo que{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 bg-clip-text font-semibold text-transparent">
              más te importa
            </span>
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6">
          {USE_CASE_CARDS.map((card) => (
            <UseCaseServiceBanner
              key={card.slug}
              href={card.href}
              title={card.title}
              headline={card.description}
              support={card.detail ?? ""}
              slides={card.bannerSlides}
            />
          ))}
        </div>
        <ProPlanPricingNote className="mt-10 sm:mt-12" compact />
      </div>
    </section>
  );
}