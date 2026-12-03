"use client";

import { useEffect, useState } from "react";
import { AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreSettings } from "@/lib/db/queries-orders";

type Form = {
  transfer_alias: string;
  transfer_cbu: string;
  transfer_holder: string;
  transfer_discount_percent: string;
  mp_access_token: string;
  mp_enabled: boolean;
};

function toForm(s: StoreSettings): Form {
  return {
    transfer_alias: s.transfer_alias,
    transfer_cbu: s.transfer_cbu,
    transfer_holder: s.transfer_holder,
    transfer_discount_percent: String(s.transfer_discount_percent),
    mp_access_token: "",
    mp_enabled: s.mp_enabled,
  };
}

export function AdminPaymentsPanel() {
  const [form, setForm] = useState<Form | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/store-settings")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setForm(toForm(data.settings));
        setHint(data.settings.mp_token_hint);
      })
      .catch(() => setError("No se pudo cargar la configuración."));
  }, []);

  async function save(extra: object = {}) {
    if (!form) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/store-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, transfer_discount_percent: Number(form.transfer_discount_percent), ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar");
      } else {
        setForm(toForm(data.settings));
        setHint(data.settings.mp_token_hint);
        setSaved(true);
      }
    } catch {
      setError("Error de conexión");
    }
    setSaving(false);
  }

  if (!form) {
    return error ? <p role="alert" className={adminUi.alertError}>{error}</p> : <AdminLoading />;
  }

  const input = (key: "transfer_alias" | "transfer_cbu" | "transfer_holder" | "transfer_discount_percent") => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
    className: `mt-1.5 w-full ${adminUi.inputPlain}`,
  });

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <section className={adminUi.card}>
        <h2 className={adminUi.sectionTitle}>Transferencia</h2>
        <p className={adminUi.cardSubtitle}>Esto es lo que ve quien compra para transferirte.</p>
        {!form.transfer_alias && !form.transfer_cbu && (
          <p className={`mt-3 ${adminUi.alertWarning}`}>Cargá tu alias o CBU: mientras tanto, la página del pedido pide los datos por WhatsApp.</p>
        )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminUi.label}>Alias<input maxLength={20} {...input("transfer_alias")} /></label>
          <label className={adminUi.label}>CBU o CVU<input inputMode="numeric" maxLength={30} {...input("transfer_cbu")} /></label>
          <label className={adminUi.label}>Titular<input maxLength={120} {...input("transfer_holder")} /></label>
          <label className={adminUi.label}>Descuento por transferencia (%)<input type="number" min={0} max={50} required {...input("transfer_discount_percent")} /></label>
        </div>
      </section>

      <section className={adminUi.card}>
        <h2 className={adminUi.sectionTitle}>Mercado Pago</h2>
        <p className={adminUi.cardSubtitle}>
          Pegá el Access Token de producción de tu cuenta (Tus integraciones → tu aplicación → Credenciales). Se guarda cifrado y no se vuelve a mostrar.
        </p>
        <label className={`mt-4 ${adminUi.label}`}>
          Access Token
          <input
            type="password"
            autoComplete="off"
            value={form.mp_access_token}
            onChange={(e) => setForm({ ...form, mp_access_token: e.target.value })}
            placeholder={hint ? `Cargado (termina en ${hint}). Dejalo vacío para conservarlo.` : "APP_USR-…"}
            className={`mt-1.5 w-full ${adminUi.inputPlain}`}
          />
        </label>
        <label className="mt-4 flex items-center gap-2 text-sm font-medium text-petroleo">
          <input type="checkbox" checked={form.mp_enabled} onChange={(e) => setForm({ ...form, mp_enabled: e.target.checked })} />
          Ofrecer Mercado Pago en la tienda
        </label>
        {hint && (
          <button type="button" disabled={saving} onClick={() => save({ mp_remove_token: true, mp_enabled: false })} className={`mt-4 ${adminUi.secondaryBtn}`}>
            Borrar el token guardado
          </button>
        )}
      </section>

      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}
      {saved && <p role="status" className={adminUi.alertSuccess}>Guardado.</p>}
      <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
        {saving ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
