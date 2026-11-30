"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ServiceHeroMedia } from "@/components/marketing/ServiceHeroMedia";
import type { ServiceHeroSlide } from "@/lib/marketing/services";

type UseCaseServiceBannerProps = {
  href: string;
  title: string;
  headline: string;
  support: string;
  slides: readonly ServiceHeroSlide[];
  accentFrom: string;
  accentTo: string;
};

export function UseCaseServiceBanner({
  href,
  title,
  headline,
  support,
  slides,
  accentFrom,
  accentTo,
}: UseCaseServiceBannerProps) {
  const multi = slides.length > 1;

  return (
    <Link
      href={href}
      className="group relative block min-h-[28rem] overflow-hidden rounded-[1.75rem] border border-white/20 shadow-lg shadow-violet-500/10 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/20 sm:min-h-[34rem] lg:min-h-[38rem]"
    >
      <div className="absolute inset-0">
        <ServiceHeroMedia slides={slides} coverScale={0.93} />
      </div>
      <div
        className={`absolute inset-0 bg-gradient-to-t ${accentFrom} ${accentTo} ${
          multi ? "opacity-45" : "opacity-70"
        }`}
        aria-hidden
      />
      <div
        className={`absolute inset-0 bg-gradient-to-t ${
          multi
            ? "from-neutral-950/85 via-neutral-950/35 to-transparent"
            : "from-neutral-950/75 via-neutral-950/30 to-neutral-950/10"
        }`}
        aria-hidden
      />

      <div className="relative flex min-h-[28rem] flex-col justify-end p-6 sm:min-h-[34rem] sm:p-8 lg:min-h-[38rem] lg:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/85 sm:text-sm">
          SOSme · {title}
        </p>
        <h3 className="mt-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl">
          {headline}
        </h3>
        {support ? (
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">
            {support}
          </p>
        ) : null}
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-white transition group-hover:gap-2">
          Conocer más
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </div>
    </Link>
  );
}