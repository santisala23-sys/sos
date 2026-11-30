"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ServiceHeroSlide } from "@/lib/marketing/services";
import { cn } from "@/lib/utils/cn";

type ServiceHeroMediaProps = {
  slides: readonly ServiceHeroSlide[];
  /** Menor que 1 = se ve más foto (menos “zoom” del object-cover). */
  coverScale?: number;
};

export function ServiceHeroMedia({
  slides,
  coverScale = 1,
}: ServiceHeroMediaProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    const id = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(id);
  }, [slides.length]);

  return (
    <>
      {slides.map((slide, index) => {
        const active = index === activeIndex;
        return (
          <Image
            key={slide.src}
            src={slide.src}
            alt={active ? slide.alt : ""}
            fill
            priority={index === 0}
            aria-hidden={!active}
            className={cn(
              "object-cover transition-opacity duration-700 ease-in-out motion-reduce:transition-none",
              active ? "opacity-100" : "opacity-0",
            )}
            style={{
              objectPosition: slide.objectPosition ?? "50% 30%",
              ...(coverScale < 1
                ? {
                    transform: `scale(${coverScale})`,
                    transformOrigin: slide.objectPosition ?? "50% 30%",
                  }
                : {}),
            }}
            sizes="100vw"
          />
        );
      })}
    </>
  );
}
