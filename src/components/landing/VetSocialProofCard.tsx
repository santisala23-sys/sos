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
    kind: "reminder" as const,
    title: "Desparasitación",
    detail: "Bruno tiene turno mañana",
    badge: "Turno",
  },
  {
    kind: "verified" as const,
    title: "¡Gracias, Tobi!",
    detail: "Por tu visita en Veterinaria San Roque",
    badge: "Visita",
  },
];

/** Pausa mínima entre avisos, para que un scroll rápido no los muestre juntos. */
const TOAST_GAP_MS = 350;

export function VetSocialProofCard() {
  const rootRef = useRef<HTMLDivElement | null>(null);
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

  const listRef = useRef<HTMLDivElement | null>(null);
  const [reached, setReached] = useState(0);
  const [shown, setShown] = useState(0);

  // Cada aviso se habilita cuando la lista sube un poco más en la pantalla.
  useEffect(() => {
    function onScroll() {
      const el = listRef.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setReached(TOASTS.length);
        setShown(TOASTS.length);
        return;
      }
      const top = el.getBoundingClientRect().top / window.innerHeight;
      const n = TOASTS.filter((_, i) => top < 0.9 - i * 0.16).length;
      setReached((prev) => Math.max(prev, n));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (shown >= reached) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 0 : TOAST_GAP_MS);
    return () => window.clearTimeout(id);
  }, [reached, shown]);

  return (
    <div
      ref={rootRef}
      className="grid items-center gap-7 rounded-[28px] border border-[#E7E3F3] bg-white p-7 shadow-[0_18px_40px_-24px_rgba(100,101,254,.45)] lg:col-span-2 lg:grid-cols-[.9fr_1.1fr] lg:gap-[60px] lg:p-10"
    >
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

      <div ref={listRef}>
        <p className="mb-3 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6465FE]">
          Así te llega cada visita
        </p>

        <div className="flex flex-col gap-2.5">
          {TOASTS.map((toast, i) => (
            <div
              key={toast.title + toast.detail}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3.5 py-3 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                i < shown ? "translate-x-0 opacity-100" : "translate-x-16 opacity-0",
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
    </div>
  );
}
