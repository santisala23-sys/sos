"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { botonPrimario } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

export function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso para copiar: el valor queda a la vista para seleccionarlo.
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-celeste px-4 py-3">
      <div className="min-w-0">
        <dt className="text-sm font-light">{label}</dt>
        <dd className="select-all break-all font-medium">{value}</dd>
      </div>
      <button type="button" onClick={copy} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-petroleo px-3 py-1.5 text-sm font-medium" aria-label={`Copiar ${label}`}>
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
      </button>
    </div>
  );
}

export function PayWithMercadoPago({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/store/orders/${token}/pagar`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        window.location.assign(data.checkout_url);
        return;
      }
      setError(data.error ?? "No pudimos abrir Mercado Pago.");
    } catch {
      setError("No hay conexión. Probá de nuevo.");
    }
    setLoading(false);
  }

  return (
    <>
      <button type="button" onClick={pay} disabled={loading} className={cn(botonPrimario, "mt-4 w-full disabled:opacity-60")}>
        {loading ? "Abriendo…" : "Pagar con Mercado Pago"}
      </button>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    </>
  );
}
