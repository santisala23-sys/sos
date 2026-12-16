"use client";

import { useEffect, useState } from "react";
import { Camera, Plus, QrCode, X } from "lucide-react";
import type { ProfileProduct } from "@/lib/db/queries-activation";
import { parseActivationInput } from "@/lib/activation/codes";
import { Button } from "@/components/ui/Button";
import { QrScanner } from "@/components/dashboard/QrScanner";

/** QR de productos vinculados al perfil: sumar uno nuevo o reemplazar uno viejo. */
export function ProfileProducts({ profileId }: { profileId: string }) {
  const endpoint = `/api/qr-profiles/${profileId}/products`;
  const [products, setProducts] = useState<ProfileProduct[]>([]);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [replaces, setReplaces] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch(endpoint);
      if (res.ok) setProducts((await res.json()).products ?? []);
    }
    void load();
  }, [endpoint]);

  const old = products.find((product) => product.id === replaces);

  function close() {
    setOpen(false);
    setScanning(false);
    setCode("");
    setReplaces("");
    setError(null);
  }

  // Solo sirven los enlaces de activación: el QR de un perfil no es un producto nuevo.
  function handleScan(text: string) {
    if (!text.includes("/activar/")) return false;
    setCode(parseActivationInput(text));
    setError(null);
    setScanning(false);
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = parseActivationInput(code);
    if (!normalized) {
      setError("Ingresá el código del QR nuevo.");
      return;
    }
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized, replaces: replaces || null }),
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
          Asignar un QR nuevo
        </Button>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setScanning((value) => !value)}
            className="min-h-12 w-full gap-2"
          >
            {scanning ? <X className="h-4 w-4" aria-hidden /> : <Camera className="h-4 w-4" aria-hidden />}
            {scanning ? "Cerrar cámara" : "Escanear con la cámara"}
          </Button>

          {scanning && <QrScanner onRead={handleScan} />}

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

          {products.length > 0 && (
            <label className="block text-sm font-bold text-neutral-800">
              ¿Qué querés hacer?
              <select
                value={replaces}
                onChange={(e) => setReplaces(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base font-normal"
              >
                <option value="">Agregarlo y conservar los que ya tengo</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    Reemplazar el {product.activation_code}
                  </option>
                ))}
              </select>
            </label>
          )}

          {old && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              El QR <strong>{old.activation_code}</strong> va a dejar de abrir este perfil y no se puede volver a activar.
              Los QR que hayas descargado o impreso desde «Ver y descargar QR» siguen funcionando.
            </p>
          )}

          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={close} disabled={saving} className="min-h-12">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="min-h-12">
              {saving ? "Guardando..." : old ? "Reemplazar QR" : "Agregar QR"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
