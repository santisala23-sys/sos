"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Package,
  PawPrint,
  Plus,
  RefreshCw,
  Ban,
  CheckCircle2,
  Clock3,
  User,
} from "lucide-react";
import type {
  ActivationStats,
  QrActivationRow,
  QrProductBatchRow,
} from "@/lib/db/queries-activation";
import type { PrintTemplateRow } from "@/lib/activation/print-template-types";
import { PROFILE_TYPES, type ProfileType } from "@/lib/profile-types";
import { formatDateTime } from "@/lib/utils/format";
import { AdminStatCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { AdminQrRelocate } from "@/components/admin/AdminQrRelocate";

function ActivationProgress({
  claimed,
  total,
}: {
  claimed: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((claimed / total) * 100) : 0;

  return (
    <div className="min-w-[120px]">
      <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
        <span className="text-green-700">{claimed} activos</span>
        <span className="text-neutral-500">{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-green-600 to-green-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function BatchCategoryBadge({ type }: { type: ProfileType }) {
  const option = PROFILE_TYPES.find((item) => item.value === type);
  const Icon =
    type === "pet" ? PawPrint : type === "object" ? Package : User;
  const styles = {
    person: "bg-violet-100 text-violet-800 border-violet-200",
    pet: "bg-amber-100 text-amber-900 border-amber-200",
    object: "bg-sky-100 text-sky-800 border-sky-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${styles[type]}`}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {option?.label ?? type}
    </span>
  );
}

function StatusBadge({ status }: { status: QrActivationRow["status"] }) {
  const styles = {
    unclaimed: "bg-amber-100 text-amber-900 border-amber-200",
    claimed: "bg-green-100 text-green-800 border-green-200",
    disabled: "bg-neutral-100 text-neutral-600 border-neutral-200",
  };
  const labels = {
    unclaimed: "Sin activar",
    claimed: "Activado",
    disabled: "Deshabilitado",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function AdminProductBatchesPanel() {
  const [batches, setBatches] = useState<QrProductBatchRow[]>([]);
  const [stats, setStats] = useState<ActivationStats | null>(null);
  const [vets, setVets] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("");
  const [productLabel, setProductLabel] = useState("");
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState("");
  const [profileType, setProfileType] = useState<ProfileType>("person");
  const [templateId, setTemplateId] = useState("");
  const [templates, setTemplates] = useState<PrintTemplateRow[]>([]);
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const [batchActivations, setBatchActivations] = useState<
    Record<string, QrActivationRow[]>
  >({});
  const [loadingBatchId, setLoadingBatchId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [batchRes, templateRes] = await Promise.all([
        fetch("/api/admin/product-batches"),
        fetch("/api/admin/print-templates"),
      ]);
      if (batchRes.ok) {
        const data = await batchRes.json();
        setBatches(data.batches ?? []);
        setStats(data.stats ?? null);
      } else {
        const data = await batchRes.json().catch(() => ({}));
        setError(
          data.error ??
            "No se pudieron cargar los lotes. Si acabás de desplegar, falta correr la migración de categoría.",
        );
      }
      if (templateRes.ok) {
        const data = await templateRes.json();
        const list = (data.templates ?? []) as PrintTemplateRow[];
        setTemplates(list);
        setTemplateId((current) => {
          if (current) return current;
          const defaultTemplate = list.find((t) => t.is_default) ?? list[0];
          return defaultTemplate?.id ?? "";
        });
      }
    } catch {
      setError("Error de conexión al cargar los lotes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    fetch("/api/admin/veterinaries")
      .then((res) => (res.ok ? res.json() : { veterinaries: [] }))
      .then((data) => setVets(data.veterinaries ?? []))
      .catch(() => {});
  }, []);

  async function toggleBatchDetail(batchId: string) {
    if (expandedBatchId === batchId) {
      setExpandedBatchId(null);
      return;
    }

    setExpandedBatchId(batchId);

    if (batchActivations[batchId]) return;

    setLoadingBatchId(batchId);
    try {
      const res = await fetch(`/api/admin/product-batches/${batchId}`);
      if (res.ok) {
        const data = await res.json();
        setBatchActivations((prev) => ({
          ...prev,
          [batchId]: data.activations ?? [],
        }));
      }
    } finally {
      setLoadingBatchId(null);
    }
  }

  async function handleUpdateVeterinary(batchId: string, veterinaryId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/product-batches/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ veterinary_id: veterinaryId || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo asignar la veterinaria");
        return;
      }
      const name = vets.find((v) => v.id === veterinaryId)?.name ?? null;
      setBatches((prev) =>
        prev.map((batch) =>
          batch.id === batchId
            ? { ...batch, veterinary_id: veterinaryId || null, veterinary_name: name }
            : batch,
        ),
      );
    } catch {
      setError("Error de conexión al asignar la veterinaria");
    }
  }

  async function handleUpdateProfileType(
    batchId: string,
    nextType: ProfileType,
  ) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/product-batches/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile_type: nextType }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo cambiar la categoría");
        return;
      }
      setBatches((prev) =>
        prev.map((batch) =>
          batch.id === batchId ? { ...batch, profile_type: nextType } : batch,
        ),
      );
    } catch {
      setError("Error de conexión al cambiar la categoría");
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/product-batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partner_name: partnerName,
          product_label: productLabel || undefined,
          quantity,
          notes: notes || undefined,
          template_id: templateId || null,
          profile_type: profileType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Error al crear lote");
        return;
      }
      setPartnerName("");
      setProductLabel("");
      setQuantity(10);
      setNotes("");
      setProfileType("person");
      setExpandedBatchId(null);
      setBatchActivations({});
      await load();
    } catch {
      setError("Error de conexión");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      {stats && (
        <section>
          <h2 className={`mb-4 ${adminUi.sectionTitle}`}>Resumen general</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStatCard
              label="Códigos generados"
              value={stats.total_codes}
              sub={`${stats.batch_count} lote${stats.batch_count === 1 ? "" : "s"}`}
              accent="violet"
              icon={<Package className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Activados"
              value={stats.claimed}
              sub={`${stats.activation_rate}% del total`}
              accent="green"
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Sin activar"
              value={stats.unclaimed}
              sub="Stock / pendientes"
              accent="amber"
              icon={<Clock3 className="h-5 w-5" />}
            />
            <AdminStatCard
              label="Deshabilitados"
              value={stats.disabled}
              sub="Códigos anulados"
              accent="neutral"
              icon={<Ban className="h-5 w-5" />}
            />
          </div>
        </section>
      )}

      <form
        onSubmit={handleCreate}
        className={adminUi.formCard}
      >
        <div className="flex items-center gap-2 text-neutral-900">
          <Plus className="h-5 w-5 text-violet-600" aria-hidden />
          <h2 className="text-lg font-bold">Nuevo lote de activación</h2>
        </div>
        <p className="mt-1 text-sm text-neutral-500">
          Genera códigos únicos y URLs para imprenta. La categoría define el
          formulario que ve quien activa el QR (persona, mascota u objeto).
        </p>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-neutral-700">
            Categoría del QR *
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {PROFILE_TYPES.map((option) => {
              const Icon =
                option.value === "pet"
                  ? PawPrint
                  : option.value === "object"
                    ? Package
                    : User;
              const selected = profileType === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-3 py-3 transition-colors ${
                    selected
                      ? "border-violet-600 bg-violet-100 text-neutral-900"
                      : "border-neutral-200 bg-white text-neutral-800 hover:border-violet-400"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Icon className="h-4 w-4" aria-hidden />
                    {option.label}
                  </span>
                  <span className="text-xs leading-snug text-neutral-500">
                    {option.value === "pet"
                      ? "Chapita, collar o libreta de mascota"
                      : option.value === "object"
                        ? "Auto, equipo u otro objeto"
                        : "Perfil de emergencia personal"}
                  </span>
                  <input
                    type="radio"
                    name="batch_profile_type"
                    value={option.value}
                    checked={selected}
                    onChange={() => setProfileType(option.value)}
                    className="sr-only"
                  />
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-neutral-700">
            Partner / marca *
            <input
              required
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="Ej. Stock propio"
              className={`mt-1 w-full ${adminUi.inputPlain}`}
            />
          </label>
          <label className="block text-sm text-neutral-700">
            Producto / etiqueta
            <input
              value={productLabel}
              onChange={(e) => setProductLabel(e.target.value)}
              placeholder="Ej. Llavero QR, Credencial plastificada"
              className={`mt-1 w-full ${adminUi.inputPlain}`}
            />
          </label>
          <label className="block text-sm text-neutral-700">
            Cantidad (máx. 500)
            <input
              type="number"
              min={1}
              max={500}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className={`mt-1 w-full ${adminUi.inputPlain}`}
            />
          </label>
          <label className="block text-sm text-neutral-700">
            Plantilla de imprenta
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className={`mt-1 w-full ${adminUi.inputPlain}`}
            >
              {templates.length === 0 ? (
                <option value="">Sin plantillas (creá una en Plantillas)</option>
              ) : (
                templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} ({template.page_width_mm}×{template.page_height_mm} mm)
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="block text-sm text-neutral-700 sm:col-span-2">
            Notas internas
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Imprenta X, entrega marzo 2026"
              className={`mt-1 w-full ${adminUi.inputPlain}`}
            />
          </label>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={creating}
          className="mt-6 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
        >
          {creating ? "Generando..." : "Crear lote"}
        </button>
      </form>

      <AdminQrRelocate
        batches={batches}
        onMoved={() => {
          setBatchActivations({});
          setExpandedBatchId(null);
          void load();
        }}
      />

      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-neutral-700">
            <Package className="h-5 w-5" aria-hidden />
            <h2 className="font-semibold">Lotes existentes</h2>
          </div>
          <button
            type="button"
            onClick={() => load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-700 shadow-sm hover:bg-violet-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Actualizar
          </button>
        </div>

        {loading && batches.length === 0 ? (
          <p className="text-neutral-500">Cargando lotes...</p>
        ) : batches.length === 0 ? (
          <p className="text-neutral-500">Todavía no hay lotes creados.</p>
        ) : (
          <div className={adminUi.tableWrap}>
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className={adminUi.tableHead}>
                <tr>
                  <th className="w-8 px-2 py-3" aria-hidden />
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Plantilla</th>
                  <th className="px-4 py-3">Generados</th>
                  <th className="px-4 py-3">Progreso</th>
                  <th className="px-4 py-3">Sin activar</th>
                  <th className="px-4 py-3">Activados</th>
                  <th className="px-4 py-3">Creado</th>
                  <th className="px-4 py-3">Exportar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {batches.map((batch) => {
                  const isExpanded = expandedBatchId === batch.id;
                  const activations = batchActivations[batch.id] ?? [];

                  return (
                    <Fragment key={batch.id}>
                      <tr
                        className="cursor-pointer text-neutral-800 hover:bg-violet-50/50"
                        onClick={() => toggleBatchDetail(batch.id)}
                      >
                        <td className="px-2 py-3 text-neutral-500">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" aria-hidden />
                          ) : (
                            <ChevronRight className="h-4 w-4" aria-hidden />
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {batch.partner_name}
                          {batch.veterinary_name && (
                            <span className="mt-0.5 block text-xs font-normal text-neutral-500">
                              En: {batch.veterinary_name}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-neutral-500">
                          {batch.product_label ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <BatchCategoryBadge type={batch.profile_type} />
                        </td>
                        <td className="px-4 py-3 text-neutral-500">
                          {batch.template_name ?? "Default"}
                        </td>
                        <td className="px-4 py-3 tabular-nums">{batch.quantity}</td>
                        <td className="px-4 py-3">
                          <ActivationProgress
                            claimed={batch.claimed_count}
                            total={batch.quantity}
                          />
                        </td>
                        <td className="px-4 py-3 tabular-nums text-amber-800">
                          {batch.unclaimed_count}
                          {batch.disabled_count > 0 && (
                            <span className="ml-1 text-xs text-neutral-500">
                              (+{batch.disabled_count} off)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-green-700">
                          {batch.claimed_count}
                        </td>
                        <td className="px-4 py-3 text-neutral-500">
                          {formatDateTime(batch.created_at)}
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-col gap-1.5">
                            <a
                              href={`/api/admin/product-batches/${batch.id}?format=pdf`}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
                            >
                              <Download className="h-3 w-3" aria-hidden />
                              Imprenta (PDF)
                            </a>
                            <a
                              href={`/api/admin/product-batches/${batch.id}?format=zip`}
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-violet-300 px-2.5 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-100"
                            >
                              <Download className="h-3 w-3" aria-hidden />
                              ZIP
                            </a>
                            <a
                              href={`/api/admin/product-batches/${batch.id}?format=csv`}
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs text-violet-800 hover:bg-violet-100"
                            >
                              CSV
                            </a>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-violet-50/30">
                          <td colSpan={10} className="px-4 py-4">
                            {loadingBatchId === batch.id ? (
                              <p className="text-sm text-neutral-500">
                                Cargando códigos del lote...
                              </p>
                            ) : activations.length === 0 ? (
                              <p className="text-sm text-neutral-500">
                                No hay códigos en este lote.
                              </p>
                            ) : (
                              <>
                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                  <label className="inline-flex items-center gap-2 text-xs text-neutral-600">
                                    Categoría
                                    <select
                                      value={batch.profile_type}
                                      onChange={(e) =>
                                        handleUpdateProfileType(
                                          batch.id,
                                          e.target.value as ProfileType,
                                        )
                                      }
                                      className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs font-medium text-neutral-800"
                                    >
                                      {PROFILE_TYPES.map((option) => (
                                        <option
                                          key={option.value}
                                          value={option.value}
                                        >
                                          {option.label}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="inline-flex items-center gap-2 text-xs text-neutral-600">
                                    Veterinaria
                                    <select
                                      value={batch.veterinary_id ?? ""}
                                      onChange={(e) => handleUpdateVeterinary(batch.id, e.target.value)}
                                      className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs font-medium text-neutral-800"
                                    >
                                      <option value="">Sin asignar</option>
                                      {vets.map((v) => (
                                        <option key={v.id} value={v.id}>
                                          {v.name}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <a
                                    href={`/api/admin/product-batches/${batch.id}?format=pdf`}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
                                  >
                                    <Download className="h-3.5 w-3.5" aria-hidden />
                                    PDF imprenta
                                  </a>
                                  {batch.template_name && (
                                    <span className="text-xs text-neutral-500">
                                      Plantilla: {batch.template_name}
                                    </span>
                                  )}
                                  <a
                                    href={`/api/admin/product-batches/${batch.id}?format=zip`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                                  >
                                    <Download className="h-3.5 w-3.5" aria-hidden />
                                    ZIP PNG/SVG
                                  </a>
                                  {batch.unclaimed_count < batch.quantity && (
                                    <a
                                      href={`/api/admin/product-batches/${batch.id}?format=pdf&only_unclaimed=1`}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-50"
                                    >
                                      PDF solo sin activar ({batch.unclaimed_count})
                                    </a>
                                  )}
                                  {batch.unclaimed_count < batch.quantity && (
                                    <a
                                      href={`/api/admin/product-batches/${batch.id}?format=zip&only_unclaimed=1`}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-50"
                                    >
                                      ZIP solo sin activar ({batch.unclaimed_count})
                                    </a>
                                  )}
                                  {batch.product_label && (
                                    <span className="text-xs text-neutral-500">
                                      Etiqueta: {batch.product_label}
                                    </span>
                                  )}
                                </div>
                                <div className="overflow-x-auto rounded-xl border border-violet-100">
                                <table className="w-full min-w-[640px] text-left text-xs">
                                  <thead className="border-b border-neutral-100 bg-neutral-50 text-neutral-500">
                                    <tr>
                                      <th className="px-3 py-2">Código</th>
                                      <th className="px-3 py-2">Estado</th>
                                      <th className="px-3 py-2">Activado</th>
                                      <th className="px-3 py-2">Slug perfil</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-neutral-100">
                                    {activations.map((activation) => (
                                      <tr key={activation.id} className="text-neutral-700">
                                        <td className="px-3 py-2 font-mono font-medium">
                                          {activation.activation_code}
                                        </td>
                                        <td className="px-3 py-2">
                                          <StatusBadge status={activation.status} />
                                        </td>
                                        <td className="px-3 py-2 text-neutral-500">
                                          {activation.claimed_at
                                            ? formatDateTime(activation.claimed_at)
                                            : "—"}
                                        </td>
                                        <td className="px-3 py-2 font-mono text-neutral-500">
                                          {activation.public_slug ?? "—"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                                </div>
                              </>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
