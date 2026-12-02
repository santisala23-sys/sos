"use client";

import { useEffect } from "react";

/** En home, salta al ancla (#catalogo, etc.) tras la navegación. */
export function ScrollToHashOnLoad() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;

    const scroll = () => {
      const target = document.querySelector(hash);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const id = window.requestAnimationFrame(scroll);
    return () => window.cancelAnimationFrame(id);
  }, []);

  return null;
}