"use client";

import { useEffect, useState } from "react";
import { Plus, QrCode } from "lucide-react";
import type { ProfileProduct } from "@/lib/db/queries-activation";
import { parseActivationInput } from "@/lib/activation/codes";
import { Button } from "@/components/ui/Button";
import {
  ADD_QR,
  ReplaceQrChoice,
  replacedProduct,
  type QrChoice,
} from "@/components/dashboard/ReplaceQrChoice";

/** QR de productos vinculados al perfil: sumar uno nuevo o reemplazar uno viejo. */
export function ProfileProducts({ profileId }: { profileId: string }) {
  const endpoint = `/api/qr-profiles/${profileId}/products`;
  const [products, setProducts] = useState<ProfileProduct[]>([]);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [choice, setChoice] = useState<QrChoice>(ADD_QR);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(endpoint);
      if (res.ok) setProducts((await res.json()).products ?? []);
    }
    void load();
  }, [endpoint]);

  const old = replacedProduct(products, choice);

  function close() {
    setOpen(false);
    setCode("");
    setChoice(ADD_QR);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = parseActivationInput(code);
    if (!normalized) {
      setError("Ingresá el código del QR nuevo.");
      return;
    }
    if (choice.replacing && !old) {
      setError("Elegí cuál QR querés reemplazar.");
      return;
    }
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized, replaces: old?.id ?? null }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        products?: ProfileProduct[];
      };
      if (!res.ok) {
        setError(data.error ?? "No pudimos agregar el QR.");
        return;
      }
      setProducts(data.products ?? []);
      setDone(
        old
          ? `Listo: ${normalized} reemplazó a ${old.activation_code}.`
          : `Listo: ${normalized} ya abre este perfil.`,
      );
      close();
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-sm sm:p-8">
      <h2 className="text-lg font-black text-neutral-900">QR de este perfil</h2>

      {products.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {products.map((product) => (
            <li key={product.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
              <QrCode className="h-4 w-4 shrink-0 text-violet-700" aria-hidden />
              <span className="font-mono text-sm font-bold tracking-wider text-neutral-900">{product.activation_code}</span>
              {product.claimed_at && (
                <span className="ml-auto text-xs text-neutral-500">
                  Desde el {new Date(product.claimed_at).toLocaleDateString("es-AR")}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">Todavía no hay productos vinculados.</p>
      )}

      <p className="mt-3 text-sm text-neutral-600">
        ¿Tenés un producto nuevo? Escaneá su QR con la <strong>cámara de tu celular</strong>: ahí elegís este perfil y si
        lo agregás o reemplazás uno anterior. También podés escribir su código acá.
      </p>

      {done && <p role="status" className="mt-3 text-sm font-semibold text-green-800">{done}</p>}

      {!open ? (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setOpen(true);
            setDone(null);
          }}
          className="mt-4 min-h-12 w-full gap-2"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Escribir el código
        </Button>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block text-sm font-bold text-neutral-800">
            Código del QR nuevo
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              placeholder="Ej. A7K9M2XP"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-3 font-mono text-base tracking-wider focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </label>

          <ReplaceQrChoice products={products} choice={choice} onChange={setChoice} />

          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={close} disabled={saving} className="min-h-12">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="min-h-12">
              {saving ? "Guardando..." : choice.replacing ? "Reemplazar QR" : "Agregar QR"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
