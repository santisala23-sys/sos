"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { botonContorno, botonPrimario } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

/** Barra fija del celular: aparece al bajar, cuando los botones del hero salen de la pantalla. */
export function MobileBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function update() {
      const acciones = document.querySelector("[data-acciones-hero]");
      setVisible(acciones ? acciones.getBoundingClientRect().bottom < 64 : window.scrollY > 480);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      data-visible={visible}
      inert={!visible}
      className={cn(
        "barra-movil fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-petroleo/10 bg-crema px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 transition-transform duration-200 motion-reduce:transition-none lg:hidden",
        visible ? "translate-y-0" : "translate-y-full",
      )}
    >
      <Link href="/activar" className={cn(botonContorno, "flex-1 !text-base")}>Activar</Link>
      <a href="#catalogo" className={cn(botonPrimario, "flex-1 !text-base")}>Elegí tu QR</a>
    </div>
  );
}
