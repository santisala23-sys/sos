"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

const IMG = "/images/landing/nueva";

export type HowItWorksPaso = {
  title: string;
  text: string;
  image: string;
  alt: string;
};

function StepCard({ paso, index }: { paso: HowItWorksPaso; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [visible, setVisible] = useState(false);
  const fromLeft = index % 2 === 0;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <li
      ref={ref}
      className={cn(
        "flex flex-col gap-3 overflow-hidden rounded-[28px] bg-crema px-7 pt-[30px]",
        "transform-gpu transition-[opacity,transform] duration-[1.35s] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]",
        visible
          ? "translate-x-0 translate-y-0 opacity-100"
          : cn(
              "opacity-0 translate-y-8",
              fromLeft ? "max-lg:-translate-x-14" : "max-lg:translate-x-14",
              "max-lg:translate-y-3",
            ),
      )}
      style={{ transitionDelay: visible ? `${index * 220}ms` : "0ms" }}
    >
      <span
        className="grid h-10 w-10 place-items-center rounded-full bg-violeta font-titulo text-lg font-semibold text-crema"
        aria-hidden
      >
        {index + 1}
      </span>
      <h3 className="text-[22px] font-medium leading-tight">{paso.title}</h3>
      <p className="text-[17px] font-light">{paso.text}</p>
      <Image
        src={`${IMG}/${paso.image}`}
        alt={paso.alt}
        width={429}
        height={900}
        className="mx-auto -mb-[90px] mt-auto h-auto w-[62%] max-w-[260px] pt-4 drop-shadow-[0_18px_24px_rgba(33,80,90,.18)] lg:w-[78%]"
      />
    </li>
  );
}

export function HowItWorksSteps({ pasos }: { pasos: HowItWorksPaso[] }) {
  return (
    <ol className="grid gap-6 lg:grid-cols-3">
      {pasos.map((paso, i) => (
        <StepCard key={paso.title} paso={paso} index={i} />
      ))}
    </ol>
  );
}