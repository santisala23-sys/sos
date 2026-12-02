"use client";

import { useState } from "react";

/** Envía JSON y deja listos el estado de carga y el mensaje de error. */
export function useSubmit() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send<T>(url: string, method: string, body?: unknown): Promise<T | null> {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar");
        return null;
      }
      return data as T;
    } catch {
      setError("Error de conexión. Probá de nuevo.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, send };
}
