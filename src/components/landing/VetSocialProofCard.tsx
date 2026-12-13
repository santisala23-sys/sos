"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const TARGET_COUNT = 7;

const TOASTS = [
  {
    kind: "reminder" as const,
    title: "Vacuna triple felina",
    detail: "Toto · mañana en Veterinaria San Roque",
    badge: "Mañana",
  },
  {
    kind: "verified" as const,
    title: "Vacuna antirrábica",
    detail: "Bruno · cargada por su veterinaria",
    badge: "Verificada",
  },
  {
    kind: "verified" as const,
    title: "Control anual",
    detail: "Luna · cargado por su veterinaria",
    badge: "Verificada",
  },
  {
    kind: "verified" as const,
    title: "Desparasitación",
    detail: "Toby · cargada por su veterinaria",
    badge: "Verificada",
  },
];

export function VetSocialProofCard() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);
  const [count, setCount] = useState(TARGET_COUNT);
  const ranRef = useRef(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || ranRef.current) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function run() {
      if (ranRef.current) return;
      ranRef.current = true;
      setActive(true);
      if (reduce) {
        setCount(TARGET_COUNT);
        return;
      }
      setCount(0);
      let t0: number | null = null;
      const duration = 900;
      function step(t: number) {
        if (t0 === null) t0 = t;
        const p = Math.min((t - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setCount(Math.round(TARGET_COUNT * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if (typeof IntersectionObserver === "undefined") {
      run();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn(
        "sv-card mt-8 max-w-[540px] rounded-[28px] border border-[#E7E3F3] bg-white p-7 shadow-[0_18px_40px_-24px_rgba(100,101,254,.45)]",
        active && "sv-on",
      )}
    >
      <style>{`
        .sv-toast {
          opacity: 0;
          transform: translateY(14px);
        }
        .sv-on .sv-toast {
          animation: svToastIn 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        .sv-on .sv-toast:nth-child(1) { animation-delay: 0s; }
        .sv-on .sv-toast:nth-child(2) { animation-delay: 0.45s; }
        .sv-on .sv-toast:nth-child(3) { animation-delay: 0.9s; }
        .sv-on .sv-toast:nth-child(4) { animation-delay: 1.35s; }
        @keyframes svToastIn {
          to { opacity: 1; transform: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sv-toast { opacity: 1; transform: none; }
          .sv-on .sv-toast { animation: none; }
        }
      `}</style>

      <div className="flex items-center gap-[18px]">
        <span
          className="min-w-[1.2ch] text-[68px] font-extrabold leading-none tracking-tight text-[#6465FE]"
          aria-hidden
        >
          {count}
        </span>
        <p className="m-0 text-lg leading-snug text-petroleo">
          <b className="font-bold">veterinarias</b> ya cargan vacunas y visitas con SOSme
          <span className="sr-only"> ({TARGET_COUNT} veterinarias)</span>
        </p>
      </div>

      <p className="mb-3 mt-[22px] text-[13px] font-bold uppercase tracking-[0.1em] text-[#6465FE]">
        Así te llega cada visita
      </p>

      <div className="flex flex-col gap-2.5">
        {TOASTS.map((toast) => (
          <div
            key={toast.title + toast.detail}
            className={cn(
              "sv-toast flex items-center gap-3 rounded-2xl px-3.5 py-3",
              toast.kind === "reminder" ? "bg-amber-50/90 ring-1 ring-amber-200/80" : "bg-[#F6F4FB]",
            )}
          >
            <span
              className={cn(
                "flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full",
                toast.kind === "reminder" ? "bg-amber-500" : "bg-[#6465FE]",
              )}
              aria-hidden
            >
              {toast.kind === "reminder" ? (
                <Bell className="h-[17px] w-[17px] text-crema" strokeWidth={2.4} />
              ) : (
                <Check className="h-[18px] w-[18px] text-crema" strokeWidth={2.6} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block text-[15px] text-petroleo">{toast.title}</strong>
              <span className="text-sm text-[#4E7480]">{toast.detail}</span>
            </div>
            <em
              className={cn(
                "ml-auto shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold not-italic",
                toast.kind === "reminder"
                  ? "bg-amarillo text-petroleo"
                  : "bg-menta text-petroleo",
              )}
            >
              {toast.badge}
            </em>
          </div>
        ))}
      </div>
    </div>
  );
}