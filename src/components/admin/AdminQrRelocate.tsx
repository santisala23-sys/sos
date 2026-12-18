"use client";

import { useRef, useState } from "react";
import { ArrowRightLeft, Camera, ScanLine, X } from "lucide-react";
import type {
  QrProductBatchRow,
  RelocatableQr,
} from "@/lib/db/queries-activation";
import { PROFILE_TYPES } from "@/lib/profile-types";
import { AdminQrCamera } from "@/components/admin/AdminQrCamera";
import { adminUi } from "@/components/admin/adminUi";

const STATUS_LABEL: Record<RelocatableQr["status"], string> = {
  unclaimed: "Sin activar",
  claimed: "Activado",
  disabled: "Deshabilitado",
};

function typeLabel(type: string) {
  return PROFILE_TYPES.find((t) => t.value === type)?.label ?? type;
}

export function AdminQrRelocate({
  batches,
  onMoved,
}: {
  batches: QrProductBatchRow[];
  onMoved: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [scanned, setScanned] = useState<RelocatableQr[]>([]);
  const [looking, setLooking] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [targetId, setTargetId] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [productLabel, setProductLabel] = useState("");
  const [moving, setMoving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const scannedIds = useRef(new Set<string>());
  const types = new Set(scanned.map((q) => q.profile_type));
  const mixed = types.size > 1;
  const qrType = scanned[0]?.profile_type;
  const compatible = batches.filter((b) => b.profile_type === qrType);

  async function addCode(raw: string) {
    const input = raw.trim();
    if (!input) return;
    setError(null);
    setNotice(null);
    setLooking(true);
    try {
      const res = await fetch(
        `/api/admin/product-batches/lookup?code=${encodeURIComponent(input)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo buscar el QR");
        return;
      }
      const qr = data.qr as RelocatableQr;
      if (scannedIds.current.has(qr.id)) {
        setNotice(`${qr.activation_code} ya estaba en la lista`);
        return;
      }
      scannedIds.current.add(qr.id);
      setScanned((prev) => [qr, ...prev]);
    } catch {
      setError("Error de conexión");
    } finally {
      setLooking(false);
      setValue("");
      inputRef.current?.focus();
    }
  }

  function openModal() {
    setModalError(null);
    const first = compatible[0];
    setMode(first ? "existing" : "new");
    setTargetId(first?.id ?? "");
    setPartnerName("");
    setProductLabel("");
    setOpen(true);
  }

  async function handleMove() {
    setModalError(null);
    setMoving(true);
    try {
      const res = await fetch("/api/admin/product-batches/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codes: scanned.map((q) => q.activation_code),
          ...(mode === "existing"
            ? { target_batch_id: targetId }
            : {
                new_batch: {
                  partner_name: partnerName,
                  product_label: productLabel || undefined,
                },
              }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(data.error ?? "No se pudieron mover los QR");
        return;
      }
      setOpen(false);
      scannedIds.current.clear();
      setScanned([]);
      setNotice(
        `Se movieron ${data.moved} QR${data.moved === 1 ? "" : "s"}` +
          (data.already_there
            ? ` (${data.already_there} ya estaban en ese lote)`
            : ""),
      );
      onMoved();
      inputRef.current?.focus();
    } catch {
      setModalError("Error de conexión");
    } finally {
      setMoving(false);
    }
  }

  const canMove =
    mode === "existing" ? Boolean(targetId) : partnerName.trim().length > 0;

  return (
    <section className={adminUi.formCard}>
      <div className="flex items-center gap-2 text-neutral-900">
        <ArrowRightLeft className="h-5 w-5 text-violet-600" aria-hidden />
        <h2 className="text-lg font-bold">Reubicar QRs en otro lote</h2>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Escaneá (o pegá el código o el enlace) de cada QR, uno atrás de otro, y
        después elegí a qué lote pasarlos o creá uno nuevo. Ideal para armar el
        lote de una veterinaria antes de llevar los QRs.
      </p>

      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void addCode(value);
        }}
      >
        <div className="relative min-w-[240px] flex-1">
          <ScanLine
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden
          />
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Código o enlace del QR"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className={adminUi.input}
            aria-label="Código del QR a reubicar"
          />
        </div>
        <button
          type="submit"
          disabled={looking || !value.trim()}
          className={adminUi.secondaryBtn}
        >
          {looking ? "Buscando..." : "Agregar"}
        </button>
        <button
          type="button"
          onClick={() => setCameraOn((on) => !on)}
          className={adminUi.secondaryBtn}
        >
          <Camera className="h-4 w-4" aria-hidden />
          {cameraOn ? "Cerrar cámara" : "Escanear con cámara"}
        </button>
      </form>

      {cameraOn && (
        <div className="mt-4 max-w-xs">
          <AdminQrCamera onRead={(text) => void addCode(text)} />
        </div>
      )}

      {error && (
        <p className={`mt-3 ${adminUi.alertError}`} role="alert">
          {error}
        </p>
      )}
      {notice && <p className={`mt-3 ${adminUi.alertSuccess}`}>{notice}</p>}

      {scanned.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className={adminUi.tableWrap}>
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className={adminUi.tableHead}>
                <tr>
                  <th className="px-3 py-2">Código</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Lote actual</th>
                  <th className="px-3 py-2">Categoría</th>
                  <th className="w-8 px-2 py-2" aria-hidden />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {scanned.map((qr) => (
                  <tr key={qr.id} className="text-neutral-700">
                    <td className="px-3 py-2 font-mono font-medium">
                      {qr.activation_code}
                    </td>
                    <td className="px-3 py-2">{STATUS_LABEL[qr.status]}</td>
                    <td className="px-3 py-2">
                      {qr.partner_name
                        ? `${qr.partner_name}${qr.product_label ? ` · ${qr.product_label}` : ""}`
                        : "Sin lote"}
                    </td>
                    <td className="px-3 py-2">{typeLabel(qr.profile_type)}</td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          {
                          scannedIds.current.delete(qr.id);
                          setScanned((prev) => prev.filter((s) => s.id !== qr.id));
                        }
                        }
                        className="text-neutral-400 hover:text-red-600"
                        aria-label={`Sacar ${qr.activation_code} de la lista`}
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {mixed && (
            <p className={adminUi.alertWarning}>
              Hay QRs de categorías distintas. Cada lote tiene una sola
              categoría: sacá de la lista los que no correspondan y movelos
              aparte.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openModal}
              disabled={mixed}
              className={adminUi.primaryBtn}
            >
              Mover {scanned.length} QR{scanned.length === 1 ? "" : "s"} a un
              lote
            </button>
            <button
              type="button"
              onClick={() => {
                scannedIds.current.clear();
                setScanned([]);
              }}
              className={adminUi.secondaryBtn}
            >
              Vaciar lista
            </button>
          </div>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="presentation"
        >
          <div
            className={adminUi.panelOverlay}
            onClick={() => !moving && setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Elegir lote destino"
            className="relative w-full max-w-md rounded-[22px] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Mover {scanned.length} QR{scanned.length === 1 ? "" : "s"}
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Categoría: {typeLabel(qrType ?? "person")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={moving}
                className="text-neutral-400 hover:text-neutral-700"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="mt-4 inline-flex gap-1 rounded-full border border-petroleo/10 bg-white p-1">
              <button
                type="button"
                onClick={() => setMode("existing")}
                className={
                  mode === "existing" ? adminUi.subTabActive : adminUi.subTabInactive
                }
              >
                Lote existente
              </button>
              <button
                type="button"
                onClick={() => setMode("new")}
                className={
                  mode === "new" ? adminUi.subTabActive : adminUi.subTabInactive
                }
              >
                Lote nuevo
              </button>
            </div>

            {mode === "existing" ? (
              <label className="mt-4 block text-sm text-neutral-700">
                Lote destino
                {compatible.length === 0 ? (
                  <p className={`mt-2 ${adminUi.alertWarning}`}>
                    No hay lotes de categoría {typeLabel(qrType ?? "person")}.
                    Creá uno nuevo.
                  </p>
                ) : (
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className={`mt-1 w-full ${adminUi.inputPlain}`}
                  >
                    {compatible.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.partner_name}
                        {b.product_label ? ` · ${b.product_label}` : ""} (
                        {b.quantity} QR)
                      </option>
                    ))}
                  </select>
                )}
              </label>
            ) : (
              <div className="mt-4 space-y-3">
                <label className="block text-sm text-neutral-700">
                  Partner / marca *
                  <input
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="Ej. Veterinaria Del Parque"
                    className={`mt-1 w-full ${adminUi.inputPlain}`}
                    autoFocus
                  />
                </label>
                <label className="block text-sm text-neutral-700">
                  Producto / etiqueta
                  <input
                    value={productLabel}
                    onChange={(e) => setProductLabel(e.target.value)}
                    placeholder="Ej. Chapitas"
                    className={`mt-1 w-full ${adminUi.inputPlain}`}
                  />
                </label>
              </div>
            )}

            {modalError && (
              <p className={`mt-3 ${adminUi.alertError}`} role="alert">
                {modalError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={moving}
                className={adminUi.secondaryBtn}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleMove}
                disabled={moving || !canMove}
                className={adminUi.primaryBtn}
              >
                {moving ? "Moviendo..." : "Mover"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
