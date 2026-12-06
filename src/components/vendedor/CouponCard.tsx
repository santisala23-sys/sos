"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** El cupón de la persona, para copiar con un toque. */
export function CouponCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code).then(
      () => setCopied(true),
      () => setCopied(false),
    );
    window.setTimeout(() => setCopied(false), 3000);
  }

  return (
    <section className="space-y-3 rounded-[28px] bg-violeta p-5 text-crema" aria-label="Tu cupón">
      <h2 className="text-2xl font-medium">Tu cupón</h2>
      <p className="rounded-2xl bg-crema py-4 text-center text-4xl font-medium tracking-[0.12em] text-petroleo">
        {code}
      </p>
      <button
        type="button"
        onClick={() => void copy()}
        className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-amarillo bg-amarillo px-6 text-xl font-medium text-petroleo"
      >
        {copied ? <Check className="h-6 w-6" aria-hidden /> : <Copy className="h-6 w-6" aria-hidden />}
        {copied ? "¡Copiado!" : "Copiar"}
      </button>
    </section>
  );
}
