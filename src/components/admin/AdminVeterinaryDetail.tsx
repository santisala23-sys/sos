"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { VeterinaryDetail } from "@/lib/db/queries-veterinaries";
import { AdminLoading, AdminSectionCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const STATUS_LABEL = { unclaimed: "Sin activar", claimed: "Activo", disabled: "Deshabilitado" } as const;
const STATUS_STYLE = {
  unclaimed: "bg-amber-100 text-amber-900",
  claimed: "bg-green-100 text-green-800",
  disabled: "bg-neutral-100 text-neutral-600",
} as const;

export function AdminVeterinaryDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const [detail, setDetail] = useState<VeterinaryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/veterinaries/${id}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) setError(data.error ?? "No se pudo cargar la veterinaria.");
        else setDetail(data);
      })
      .catch(() => {
        if (!cancelled) setError("Error de conexión");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const back = (
    <button type="button" className={adminUi.secondaryBtn} onClick={onBack}>
      <ArrowLeft className="h-4 w-4" />
      Volver al listado
    </button>
  );

  if (error) {
    return (
      <div className="space-y-4">
        {back}
        <p role="alert" className={adminUi.alertError}>{error}</p>
      </div>
    );
  }
  if (!detail) return <AdminLoading />;

  const { veterinary, batches, qrs, scans } = detail;
  const active = qrs.filter((q) => q.status === "claimed").length;
  const pending = qrs.filter((q) => q.status === "unclaimed").length;
  const totalScans = qrs.reduce((n, q) => n + q.scan_count, 0);

  // Movimiento: activaciones y escaneos juntos, lo más nuevo primero.
  const events = [
    ...qrs
      .filter((q) => q.claimed_at)
      .map((q) => ({
        key: `a-${q.id}`,
        at: q.claimed_at as string,
        label: "QR activado",
        who: q.beneficiary_name,
        code: q.activation_code,
        tone: "bg-green-100 text-green-800",
      })),
    ...scans.map((s) => ({
      key: `s-${s.id}`,
      at: s.scanned_at,
      label: s.alert_type === "sos" ? "Escaneo SOS" : "Escaneo",
      who: s.beneficiary_name,
      code: s.activation_code,
      tone: s.alert_type === "sos" ? "bg-red-100 text-red-800" : "bg-sky-100 text-sky-800",
    })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at));

  return (
    <div className="space-y-6">
      {back}
      <AdminSectionCard
        title={veterinary.name}
        subtitle={[veterinary.address, veterinary.phone].filter(Boolean).join(" · ") || "Sin datos de contacto"}
      >
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div><dt className="text-neutral-500">QRs activos</dt><dd className="text-2xl font-semibold">{active}</dd></div>
          <div><dt className="text-neutral-500">Sin activar</dt><dd className="text-2xl font-semibold">{pending}</dd></div>
          <div><dt className="text-neutral-500">Escaneos</dt><dd className="text-2xl font-semibold">{totalScans}</dd></div>
          <div><dt className="text-neutral-500">Lotes</dt><dd className="text-2xl font-semibold">{batches.length}</dd></div>
        </dl>
        {batches.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm text-neutral-600">
            {batches.map((b) => (
              <li key={b.id}>
                Lote «{b.partner_name}»{b.product_label ? ` · ${b.product_label}` : ""} · {b.quantity} QR · {formatDateTime(b.created_at)}
              </li>
            ))}
          </ul>
        )}
      </AdminSectionCard>

      <AdminSectionCard title="QR por QR" subtitle={`${qrs.length} en total`}>
        {qrs.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Todavía no hay QRs. Asigná un lote a esta veterinaria desde Lotes de activación.
          </p>
        ) : (
          <div className={adminUi.tableWrap}>
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className={adminUi.tableHead}>
                <tr>
                  <th className="px-4 py-3 font-medium">Código</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Mascota</th>
                  <th className="px-4 py-3 font-medium">Activado</th>
                  <th className="px-4 py-3 font-medium">Escaneos</th>
                  <th className="px-4 py-3 font-medium">Último escaneo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {qrs.map((q) => (
                  <tr key={q.id} className={adminUi.tableRow}>
                    <td className="px-4 py-3 font-mono text-xs">{q.activation_code}</td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[q.status])}>
                        {STATUS_LABEL[q.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">{q.beneficiary_name ?? "—"}</td>
                    <td className="px-4 py-3 text-neutral-600">{q.claimed_at ? formatDateTime(q.claimed_at) : "—"}</td>
                    <td className="px-4 py-3">
                      {q.scan_count}
                      {q.sos_count > 0 && <span className="ml-1 text-xs text-red-700">({q.sos_count} SOS)</span>}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{q.last_scan_at ? formatDateTime(q.last_scan_at) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminSectionCard>

      <AdminSectionCard title="Movimiento" subtitle="Activaciones y escaneos de sus QRs, lo más reciente primero">
        {events.length === 0 ? (
          <p className="text-sm text-neutral-500">Todavía no hubo movimiento.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {events.slice(0, 150).map((e) => (
              <li key={e.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                <span className="w-40 shrink-0 text-neutral-500">{formatDateTime(e.at)}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", e.tone)}>{e.label}</span>
                <span>{e.who ?? "—"}</span>
                <span className="font-mono text-xs text-neutral-500">{e.code}</span>
              </li>
            ))}
          </ul>
        )}
      </AdminSectionCard>
    </div>
  );
}
