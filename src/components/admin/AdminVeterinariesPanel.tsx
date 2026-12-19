"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Stethoscope, Trash2 } from "lucide-react";
import type { VeterinaryAdminRow as VeterinaryRow } from "@/lib/db/queries-veterinaries";
import { AdminVeterinaryDetail } from "@/components/admin/AdminVeterinaryDetail";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import { AdminEmptyState, AdminLoading, AdminSectionCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { cn } from "@/lib/utils/cn";

type FormState = {
  name: string;
  address: string;
  phone: string;
  sort_order: string;
  is_active: boolean;
};

const emptyForm: FormState = {
  name: "",
  address: "",
  phone: "",
  sort_order: "0",
  is_active: true,
};

function rowToForm(row: VeterinaryRow): FormState {
  return {
    name: row.name,
    address: row.address,
    phone: row.phone,
    sort_order: String(row.sort_order),
    is_active: row.is_active,
  };
}

export function AdminVeterinariesPanel() {
  const [rows, setRows] = useState<VeterinaryRow[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<VeterinaryRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/veterinaries");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudieron cargar las veterinarias.");
        return;
      }
      setRows(data.veterinaries ?? []);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  function resetForm() {
    setForm(emptyForm);
    setEditId(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        address: form.address,
        phone: form.phone,
        sort_order: Number(form.sort_order),
        is_active: form.is_active,
      };
      const res = await fetch(
        editId ? `/api/admin/veterinaries/${editId}` : "/api/admin/veterinaries",
        {
          method: editId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar");
        return;
      }
      resetForm();
      await load();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/admin/veterinaries/${toDelete.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setError("No se pudo borrar");
      setDeleting(false);
      return;
    }
    if (editId === toDelete.id) resetForm();
    setToDelete(null);
    setDeleting(false);
    await load();
  }

  if (loading) return <AdminLoading />;
  if (openId) return <AdminVeterinaryDetail id={openId} onBack={() => setOpenId(null)} />;

  return (
    <div className="space-y-6">
      <AdminSectionCard
        icon={<Stethoscope className="h-5 w-5" />}
        title={editId ? "Editar veterinaria" : "Nueva veterinaria"}
        subtitle="Las activas aparecen en el selector al activar un QR de mascota. Tocá una fila para ver sus QRs y su movimiento."
      >
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className={adminUi.label}>Nombre *</span>
            <input
              className={adminUi.inputPlain}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              maxLength={160}
              placeholder="Ej: Veterinaria San Roque"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className={adminUi.label}>Dirección</span>
            <input
              className={adminUi.inputPlain}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              maxLength={200}
            />
          </label>
          <label className="block">
            <span className={adminUi.label}>Teléfono</span>
            <input
              className={adminUi.inputPlain}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              maxLength={40}
            />
          </label>
          <label className="block">
            <span className={adminUi.label}>Orden</span>
            <input
              className={adminUi.inputPlain}
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
            />
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
            />
            <span className="text-sm text-neutral-700">Visible en activación (activa)</span>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" className={adminUi.primaryBtn} disabled={saving}>
              <Plus className="h-4 w-4" />
              {saving ? "Guardando…" : editId ? "Guardar cambios" : "Agregar veterinaria"}
            </button>
            {editId && (
              <button type="button" className={adminUi.secondaryBtn} onClick={resetForm}>
                Cancelar edición
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className={`sm:col-span-2 ${adminUi.alertError}`}>
              {error}
            </p>
          )}
        </form>
      </AdminSectionCard>

      <AdminSectionCard title="Listado" subtitle={`${rows.length} registrada(s)`}>
        {rows.length === 0 ? (
          <AdminEmptyState>Todavía no hay veterinarias cargadas.</AdminEmptyState>
        ) : (
          <div className={adminUi.tableWrap}>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className={adminUi.tableHead}>
                <tr>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Contacto</th>
                  <th className="px-4 py-3 font-medium">QRs activos</th>
                  <th className="px-4 py-3 font-medium">Orden</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="w-24 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {rows.map((row) => (
                  <tr key={row.id} className={cn(adminUi.tableRow, "cursor-pointer")} onClick={() => setOpenId(row.id)}>
                    <td className="px-4 py-3 font-medium">{row.name}</td>
                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {[row.address, row.phone].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.active_qrs}
                      {row.batch_count > 0 && (
                        <span className="ml-1 text-xs text-neutral-500">
                          ({row.batch_count} lote{row.batch_count === 1 ? "" : "s"})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{row.sort_order}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          row.is_active ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600",
                        )}
                      >
                        {row.is_active ? "Activa" : "Oculta"}
                      </span>
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-petroleo hover:bg-celeste"
                          aria-label="Editar"
                          onClick={() => {
                            setEditId(row.id);
                            setForm(rowToForm(row));
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                          aria-label="Borrar"
                          onClick={() => setToDelete(row)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminSectionCard>

      <AdminConfirmDialog
        open={Boolean(toDelete)}
        title="¿Borrar veterinaria?"
        description={
          toDelete
            ? `Se elimina «${toDelete.name}». Los perfiles que la tenían asignada quedarán sin veterinaria.`
            : ""
        }
        confirmLabel="Borrar"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}