"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Check, Plus, X } from "lucide-react";
import type { PetPreventiveItem, PreventiveKind, VisitTag } from "@/types/database";
import { formatVisitDate, PREVENTIVE_KINDS, VISIT_TAGS } from "@/lib/pet-medical";
import { addToIso, describeDue, sortByDue, todayIso } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";
import { VisitFilePicker, type PendingVisitFile } from "@/components/vet/VisitFilePicker";
import { Chip, Field, FormError, inputClass, NextDateField, SubmitButton } from "@/components/health-book/fields";
import { useSubmit } from "@/components/health-book/useSubmit";

/** Lo aplicado en esta visita. `id` null = todavía no está en la libreta. */
type Application = {
  key: string;
  id: string | null;
  kind: PreventiveKind;
  name: string;
  next: string;
};

const REASONS = ["Control", "Refuerzo de vacuna", "Revisar tratamiento", "Sacar puntos"];
const WHEN = [
  { label: "1 semana", days: 7 },
  { label: "15 días", days: 15 },
  { label: "1 mes", months: 1 },
  { label: "3 meses", months: 3 },
  { label: "6 meses", months: 6 },
  { label: "1 año", months: 12 },
];

const IDENTITY_KEY = "sosme_vet_identity";
const DEFAULT_MONTHS: Record<PreventiveKind, number> = { vaccine: 12, deworming: 3, checkup: 0 };

function suggestedNext(kind: PreventiveKind, from: string): string {
  const months = DEFAULT_MONTHS[kind];
  return months && from ? addToIso(from, { months }) : "";
}

function fromItem(item: PetPreventiveItem, date: string): Application {
  return { key: item.id, id: item.id, kind: item.kind, name: item.name, next: suggestedNext(item.kind, date) };
}

function readIdentity(): { name: string; license: string } {
  try {
    const saved = JSON.parse(window.localStorage.getItem(IDENTITY_KEY) ?? "{}");
    return { name: String(saved.name ?? ""), license: String(saved.license ?? "") };
  } catch {
    return { name: "", license: "" };
  }
}

export function VetVisitForm({
  token,
  items,
  initialItemId,
  onDirty,
  onSaved,
}: {
  token: string;
  items: PetPreventiveItem[];
  initialItemId?: string;
  onDirty: () => void;
  onSaved: (calendarFailed: string[], scheduled: string | null) => void;
}) {
  const [date, setDate] = useState(todayIso);
  const [summary, setSummary] = useState("");
  const [indications, setIndications] = useState("");
  const [tags, setTags] = useState<VisitTag[]>(["checkup"]);
  const [applications, setApplications] = useState<Application[]>(() =>
    items.filter((item) => item.id === initialItemId).map((item) => fromItem(item, todayIso())),
  );
  const [next, setNext] = useState<{ reason: string; date: string } | null>(null);
  const [weight, setWeight] = useState("");
  const [files, setFiles] = useState<PendingVisitFile[]>([]);
  // El formulario solo se monta en el navegador, así que se puede leer de entrada.
  const [identity, setIdentity] = useState(readIdentity);
  const [editIdentity, setEditIdentity] = useState(() => !identity.name || !identity.license);
  const [newCount, setNewCount] = useState(0);
  const { saving, error, send } = useSubmit();

  useEffect(() => {
    if (summary || indications || weight || files.length || next) onDirty();
  }, [summary, indications, weight, files, next, onDirty]);

  function toggleItem(item: PetPreventiveItem) {
    onDirty();
    setApplications((prev) =>
      prev.some((row) => row.id === item.id)
        ? prev.filter((row) => row.id !== item.id)
        : [...prev, fromItem(item, date)],
    );
  }

  function addNew() {
    onDirty();
    setNewCount((n) => n + 1);
    setApplications((prev) => [
      ...prev,
      { key: `new-${newCount}`, id: null, kind: "vaccine", name: "", next: suggestedNext("vaccine", date) },
    ]);
  }

  function patch(key: string, changes: Partial<Application>) {
    setApplications((prev) => prev.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  }

  function changeDate(value: string) {
    setDate(value);
    setApplications((prev) => prev.map((row) => ({ ...row, next: suggestedNext(row.kind, value) })));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Un nombre que ya existe actualiza ese registro en vez de duplicarlo.
    const resolved = applications.map((row) => {
      const match =
        row.id ??
        items.find((item) => item.kind === row.kind && item.name.trim().toLowerCase() === row.name.trim().toLowerCase())?.id ??
        null;
      return { id: match, kind: row.kind, name: row.name, next_due_at: row.next || null };
    });
    const derived = resolved.map((row) => row.kind).filter((kind) => kind !== "checkup") as VisitTag[];
    const data = await send<{ calendar_failed?: string[] }>(`/api/vet-view/${token}/records`, "POST", {
      visit_date: date,
      summary,
      indications,
      tags: [...new Set([...tags, ...derived])],
      vet_name: identity.name,
      vet_license: identity.license,
      weight_kg: weight.trim().replace(",", ".") || null,
      attachments: files,
      applications: resolved,
      next_visit: next && {
        // Repetir el motivo de una cita ya cargada la reprograma en vez de duplicarla.
        id: items.find((item) => item.kind === "checkup" && item.name.trim().toLowerCase() === next.reason.trim().toLowerCase())?.id ?? null,
        reason: next.reason,
        date: next.date,
      },
    });
    if (!data) return;
    try {
      window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
    } catch {
      // Navegación privada: simplemente no se recuerda.
    }
    const failed = data.calendar_failed ?? [];
    const scheduled = next && !failed.includes(next.reason.trim()) ? `${next.reason.trim()}, ${formatVisitDate(next.date)}` : null;
    onSaved(failed, scheduled);
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <Field label="Qué se hizo">
        <textarea
          required
          minLength={3}
          maxLength={4000}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Ej: control general, aplicación de antirrábica"
          className={cn(inputClass, "min-h-24 resize-y")}
        />
      </Field>

      <Field label="Indicaciones para el tutor" optional>
        <textarea
          maxLength={4000}
          value={indications}
          onChange={(e) => setIndications(e.target.value)}
          placeholder="Ej: reposo 24 hs, medicación cada 12 hs"
          className={cn(inputClass, "min-h-20 resize-y")}
        />
      </Field>

      <fieldset className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
        <legend className="px-1 text-sm font-black text-teal-950">¿Qué se aplicó?</legend>
        <p className="text-xs text-neutral-600">Tocá lo que corresponda. Se actualiza el calendario del tutor.</p>
        <div className="flex flex-wrap gap-2">
          {sortByDue(items).map((item) => {
            const active = applications.some((row) => row.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleItem(item)}
                className={cn(
                  "flex min-h-11 max-w-full items-center gap-2 rounded-2xl border px-3 py-1.5 text-left text-sm font-semibold",
                  active ? "border-teal-700 bg-teal-700 text-white" : "border-neutral-300 bg-white text-neutral-800",
                )}
              >
                {active && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                <span className="min-w-0 break-words">
                  {item.name}
                  <span className={cn("block text-xs font-normal", active ? "text-teal-50" : "text-neutral-500")}>
                    {describeDue(item)}
                  </span>
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={addNew}
            className="flex min-h-11 items-center gap-1.5 rounded-2xl border border-dashed border-teal-500 bg-white px-3 text-sm font-bold text-teal-900"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {items.length ? "Otra" : "Agregar"}
          </button>
        </div>

        {applications.map((row) => (
          <div key={row.key} className="space-y-3 rounded-xl border border-neutral-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 break-words font-bold text-neutral-900">{row.id ? row.name : "Nueva aplicación"}</p>
              <button
                type="button"
                aria-label={`Quitar ${row.name || "la aplicación nueva"}`}
                onClick={() => setApplications((prev) => prev.filter((other) => other.key !== row.key))}
                className="-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-neutral-500"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            {!row.id && (
              <>
                <div className="flex flex-wrap gap-2">
                  {PREVENTIVE_KINDS.map((kind) => (
                    <Chip
                      key={kind.value}
                      active={row.kind === kind.value}
                      onClick={() => patch(row.key, { kind: kind.value, next: suggestedNext(kind.value, date) })}
                    >
                      {kind.label}
                    </Chip>
                  ))}
                </div>
                <Field label="Nombre">
                  <input required maxLength={200} value={row.name} onChange={(e) => patch(row.key, { name: e.target.value })} placeholder="Ej: Antirrábica" className={inputClass} />
                </Field>
              </>
            )}
            <NextDateField
              label={row.kind === "checkup" ? "Próxima cita" : "Próxima aplicación"}
              from={date}
              value={row.next}
              onChange={(next) => patch(row.key, { next })}
            />
          </div>
        ))}
      </fieldset>

      {next ? (
        <fieldset className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
          <legend className="px-1 text-sm font-black text-teal-950">Próxima visita</legend>
          <Field label="Motivo">
            <input required maxLength={200} value={next.reason} onChange={(e) => setNext({ ...next, reason: e.target.value })} placeholder="Ej: control post tratamiento" className={inputClass} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((reason) => (
              <Chip key={reason} active={next.reason === reason} onClick={() => setNext({ ...next, reason })}>
                {reason}
              </Chip>
            ))}
          </div>
          <p className="text-sm font-semibold text-neutral-800">¿Cuándo?</p>
          <div className="flex flex-wrap gap-2">
            {WHEN.map((option) => {
              const value = addToIso(date, option);
              return (
                <Chip key={option.label} active={next.date === value} onClick={() => setNext({ ...next, date: value })}>
                  {option.label}
                </Chip>
              );
            })}
          </div>
          <input type="date" required aria-label="Fecha de la próxima visita" min={addToIso(todayIso(), { days: 1 })} value={next.date} onChange={(e) => setNext({ ...next, date: e.target.value })} className={inputClass} />
          <p className="text-xs text-neutral-600">Queda en el calendario y al tutor le llega un recordatorio.</p>
          <button type="button" onClick={() => setNext(null)} className="min-h-11 text-sm font-bold text-neutral-600 underline underline-offset-2">
            No programar
          </button>
        </fieldset>
      ) : (
        <button
          type="button"
          onClick={() => setNext({ reason: "", date: "" })}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-500 bg-white text-sm font-bold text-teal-900"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden />
          Programar próxima visita
        </button>
      )}

      <div>
        <p className="text-sm font-semibold text-neutral-800">Tipo de visita</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {VISIT_TAGS.map((tag) => (
            <Chip
              key={tag.value}
              active={tags.includes(tag.value)}
              onClick={() => setTags((prev) => (prev.includes(tag.value) ? prev.filter((t) => t !== tag.value) : [...prev, tag.value]))}
            >
              {tag.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          <input type="date" required max={todayIso()} value={date} onChange={(e) => changeDate(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Peso (kg)" optional>
          <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="12,5" className={inputClass} />
        </Field>
      </div>

      <VisitFilePicker files={files} onChange={setFiles} accent="teal" />

      {editIdentity ? (
        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <Field label="Tu nombre">
            <input required minLength={2} maxLength={120} autoComplete="name" value={identity.name} onChange={(e) => setIdentity({ ...identity, name: e.target.value })} placeholder="Ej: Dra. Pérez" className={inputClass} />
          </Field>
          <Field label="Matrícula">
            <input required minLength={2} maxLength={60} value={identity.license} onChange={(e) => setIdentity({ ...identity, license: e.target.value })} placeholder="Ej: MP 12345" className={inputClass} />
          </Field>
          <p className="text-xs text-neutral-500">Quedan recordados en este dispositivo para la próxima visita.</p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
          <p className="min-w-0 break-words text-sm text-neutral-700">
            Firma <strong>{identity.name}</strong> · {identity.license}
          </p>
          <button type="button" onClick={() => setEditIdentity(true)} className="min-h-11 shrink-0 text-sm font-bold text-teal-800 underline underline-offset-2">
            Cambiar
          </button>
        </div>
      )}

      <FormError message={error} />
      <SubmitButton saving={saving}>Guardar visita</SubmitButton>
    </form>
  );
}
