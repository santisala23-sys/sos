"use client";

import { useState } from "react";
import { campoTienda, tarjetaTienda } from "@/components/store/StoreShell";
import { botonPrimario } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

export function WithdrawalForm() {
  const [form, setForm] = useState({ name: "", email: "", order_reference: "", message: "" });
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/store/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setCode(data.code);
      else setError(data.error ?? "No pudimos registrar tu solicitud.");
    } catch {
      setError("No hay conexión. Probá de nuevo.");
    }
    setSending(false);
  }

  if (code) {
    return (
      <div role="status" className="mt-6 max-w-xl rounded-[22px] bg-menta p-6">
        <p className="text-xl font-medium">Registramos tu solicitud.</p>
        <p className="mt-2">Tu código es <strong>{code}</strong>. Guardalo: nos vamos a contactar para coordinar la devolución.</p>
      </div>
    );
  }

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }),
    className: campoTienda,
  });

  return (
    <form onSubmit={handleSubmit} className={cn(tarjetaTienda, "mt-6 max-w-xl space-y-3")}>
      <label className="block text-sm font-medium">Nombre y apellido<input required maxLength={120} autoComplete="name" {...field("name")} /></label>
      <label className="block text-sm font-medium">Email de la compra<input required type="email" maxLength={200} autoComplete="email" {...field("email")} /></label>
      <label className="block text-sm font-medium">Número de pedido <span className="font-light">(si lo tenés)</span><input maxLength={60} {...field("order_reference")} /></label>
      <label className="block text-sm font-medium">Comentario <span className="font-light">(opcional)</span><textarea rows={3} maxLength={1000} {...field("message")} /></label>
      {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={sending} className={cn(botonPrimario, "w-full disabled:opacity-60")}>
        {sending ? "Enviando…" : "Me arrepiento de mi compra"}
      </button>
    </form>
  );
}
