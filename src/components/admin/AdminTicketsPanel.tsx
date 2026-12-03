"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Phone } from "lucide-react";
import type { SupportTicketRow, TicketCounts } from "@/lib/db/queries-support";
import { TICKET_STATUSES, ticketCategoryLabel, type TicketStatus } from "@/lib/support/tickets";
import { formatDateTime } from "@/lib/utils/format";
import { AdminBadge, AdminEmptyState, AdminLoading, AdminSubTabs } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";

type Filter = TicketStatus | "todos";

const STATUS_TONE = { nuevo: "red", en_curso: "amber", resuelto: "green" } as const;

function TicketCard({ ticket, onSaved }: { ticket: SupportTicketRow; onSaved: () => Promise<void> }) {
  const [note, setNote] = useState(ticket.admin_note);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(patch: { status?: TicketStatus; admin_note?: string }) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No se pudo guardar");
        return;
      }
      await onSaved();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  const status = TICKET_STATUSES.find((s) => s.id === ticket.status);
  const phoneDigits = ticket.contact_phone?.replace(/\D/g, "");

  return (
    <article className={adminUi.card}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-medium">#{ticket.ticket_number} · {ticketCategoryLabel(ticket.category)}</h2>
        <AdminBadge tone={STATUS_TONE[ticket.status]}>{status?.label}</AdminBadge>
        <span className="ml-auto text-xs text-neutral-500">{formatDateTime(ticket.created_at)}</span>
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words rounded-2xl bg-celeste/50 px-4 py-3 text-sm leading-relaxed">
        {ticket.message}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {ticket.full_name && <span className="font-medium">{ticket.full_name}</span>}
        <a href={`mailto:${ticket.email}?subject=${encodeURIComponent(`SOSme · reporte #${ticket.ticket_number}`)}`} className="inline-flex items-center gap-1.5 break-all underline underline-offset-4">
          <Mail className="h-4 w-4 shrink-0" aria-hidden />
          {ticket.email}
        </a>
        {ticket.contact_phone && (
          <a href={phoneDigits ? `https://wa.me/${phoneDigits}` : undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 underline underline-offset-4">
            <Phone className="h-4 w-4" aria-hidden />
            {ticket.contact_phone}
          </a>
        )}
        {ticket.page_path && <span className="break-all text-xs text-neutral-500">Desde {ticket.page_path}</span>}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={adminUi.label}>
          Estado
          <select
            value={ticket.status}
            disabled={saving}
            onChange={(e) => save({ status: e.target.value as TicketStatus })}
            className={`mt-1 block ${adminUi.inputPlain}`}
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
        <label className={`min-w-[min(100%,16rem)] flex-1 ${adminUi.label}`}>
          Nota interna
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={2000}
            placeholder="Solo la ve el equipo"
            className={`mt-1 block w-full ${adminUi.inputPlain}`}
          />
        </label>
        <button
          type="button"
          disabled={saving || note.trim() === ticket.admin_note}
          onClick={() => save({ admin_note: note })}
          className={adminUi.secondaryBtn + " disabled:opacity-50"}
        >
          Guardar nota
        </button>
      </div>
      {error && <p role="alert" className={`mt-3 ${adminUi.alertError}`}>{error}</p>}
    </article>
  );
}

export function AdminTicketsPanel({ onNewCountChange }: { onNewCountChange: (count: number) => void }) {
  const [filter, setFilter] = useState<Filter>("nuevo");
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [counts, setCounts] = useState<TicketCounts>({ nuevo: 0, en_curso: 0, resuelto: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/tickets${filter === "todos" ? "" : `?status=${filter}`}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudieron cargar los tickets.");
        return;
      }
      setTickets(data.tickets);
      setCounts(data.counts);
      onNewCountChange(data.counts.nuevo);
      setError(null);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, [filter, onNewCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  const total = counts.nuevo + counts.en_curso + counts.resuelto;

  return (
    <div className="space-y-4">
      <AdminSubTabs
        tabs={[
          ...TICKET_STATUSES.map((s) => ({ id: s.id, label: `${s.label} (${counts[s.id]})` })),
          { id: "todos", label: `Todos (${total})` },
        ]}
        active={filter}
        onChange={(id) => {
          if (id === filter) return;
          setLoading(true);
          setTickets([]);
          setFilter(id as Filter);
        }}
      />
      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}
      {loading ? (
        <AdminLoading />
      ) : tickets.length === 0 ? (
        !error && <AdminEmptyState>No hay tickets en esta vista.</AdminEmptyState>
      ) : (
        tickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} onSaved={load} />)
      )}
    </div>
  );
}
