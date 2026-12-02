"use client";

import { useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import type { PetPreventiveItem, PreventiveKind } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { formatVisitDate, PREVENTIVE_KIND_LABELS } from "@/lib/pet-medical";
import { addToIso, applyActionLabel, todayIso } from "@/lib/health-book";
import { Field, FormError, inputClass, NextDateField, SubmitButton } from "./fields";
import { useSubmit } from "./useSubmit";

type ItemResponse = { item: PetPreventiveItem };

const DEFAULT_MONTHS: Record<PreventiveKind, number> = { vaccine: 12, deworming: 3, checkup: 0 };

const NAME_PLACEHOLDER: Record<PreventiveKind, string> = {
  vaccine: "Ej: Antirrábica, Séxtuple",
  deworming: "Ej: Pipeta, comprimido",
  checkup: "Ej: Control anual",
};

function suggestedNext(kind: PreventiveKind, from: string): string {
  const months = DEFAULT_MONTHS[kind];
  return months ? addToIso(from, { months }) : "";
}

export function ApplyDoseForm({
  petId,
  item,
  onSaved,
}: {
  petId: string;
  item: PetPreventiveItem;
  onSaved: (item: PetPreventiveItem) => void;
}) {
  const [applied, setApplied] = useState(todayIso);
  const [next, setNext] = useState(() => suggestedNext(item.kind, todayIso()));
  const { saving, error, send } = useSubmit();

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = await send<ItemResponse>(
          `/api/qr-profiles/${petId}/preventive/${item.id}/doses`,
          "POST",
          { applied_at: applied, next_due_at: next || null },
        );
        if (data) onSaved(data.item);
      }}
    >
      <Field label={item.kind === "checkup" ? "¿Cuándo fue?" : "¿Cuándo se aplicó?"}>
        <input
          type="date"
          required
          max={todayIso()}
          value={applied}
          onChange={(e) => {
            setApplied(e.target.value);
            setNext(suggestedNext(item.kind, e.target.value));
          }}
          className={inputClass}
        />
      </Field>
      <NextDateField
        label={item.kind === "checkup" ? "Próxima cita" : "Próxima aplicación"}
        from={applied}
        value={next}
        onChange={setNext}
      />
      <FormError message={error} />
      <SubmitButton saving={saving}>Guardar</SubmitButton>
    </form>
  );
}

export function NewItemForm({
  petId,
  kind,
  existing,
  onSaved,
  onPickExisting,
}: {
  petId: string;
  kind: PreventiveKind;
  existing: PetPreventiveItem[];
  onSaved: (item: PetPreventiveItem) => void;
  onPickExisting: (item: PetPreventiveItem) => void;
}) {
  const [name, setName] = useState("");
  const [applied, setApplied] = useState(() => (kind === "checkup" ? "" : todayIso()));
  const [next, setNext] = useState(() => (kind === "checkup" ? "" : suggestedNext(kind, todayIso())));
  const { saving, error, send } = useSubmit();

  return (
    <div className="space-y-5">
      {existing.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-neutral-800">¿Es una que ya tenés?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {existing.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onPickExisting(item)}
                className="min-h-10 max-w-full break-words rounded-full border border-teal-300 bg-teal-50 px-4 py-1.5 text-sm font-semibold text-teal-900"
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="mt-4 border-t border-neutral-200 pt-4 text-sm font-semibold text-neutral-800">
            O cargá una nueva
          </p>
        </div>
      )}
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = await send<ItemResponse>(`/api/qr-profiles/${petId}/preventive`, "POST", {
            kind,
            name,
            last_applied_at: applied || null,
            next_due_at: next || null,
          });
          if (data) onSaved(data.item);
        }}
      >
        <Field label="Nombre">
          <input
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={NAME_PLACEHOLDER[kind]}
            className={inputClass}
          />
        </Field>
        <Field
          label={kind === "checkup" ? "Fecha en que se hizo" : "Fecha de aplicación"}
          optional
        >
          <input
            type="date"
            max={todayIso()}
            value={applied}
            onChange={(e) => {
              setApplied(e.target.value);
              if (e.target.value) setNext(suggestedNext(kind, e.target.value));
            }}
            className={inputClass}
          />
        </Field>
        <NextDateField
          label={kind === "checkup" ? "Próxima cita" : "Próxima aplicación"}
          from={applied || todayIso()}
          value={next}
          onChange={setNext}
        />
        <FormError message={error} />
        <SubmitButton saving={saving}>Guardar</SubmitButton>
      </form>
    </div>
  );
}

export function ItemDetail({
  petId,
  item,
  canWrite,
  onApply,
  onChanged,
  onDeleted,
}: {
  petId: string;
  item: PetPreventiveItem;
  canWrite: boolean;
  onApply: () => void;
  onChanged: (item: PetPreventiveItem, message: string) => void;
  onDeleted: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [next, setNext] = useState(item.next_due_at ?? "");
  const { saving, error, send } = useSubmit();
  const base = `/api/qr-profiles/${petId}/preventive/${item.id}`;
  const doses = item.doses ?? [];
  const dirty = name !== item.name || next !== (item.next_due_at ?? "");

  return (
    <div className="space-y-6">
      <p className="text-sm font-semibold text-teal-800">{PREVENTIVE_KIND_LABELS[item.kind]}</p>

      {canWrite && (
        <Button type="button" variant="accent" onClick={onApply} className="min-h-12 w-full gap-2">
          <CheckCircle2 className="h-5 w-5" aria-hidden />
          {applyActionLabel(item.kind)}
        </Button>
      )}

      <section aria-label="Historial">
        <h3 className="text-sm font-black text-neutral-900">Historial</h3>
        {doses.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Todavía no hay aplicaciones registradas.</p>
        ) : (
          <ul className="mt-2 divide-y divide-neutral-200 rounded-xl border border-neutral-200">
            {doses.map((dose) => (
              <li key={dose.id} className="flex items-center justify-between gap-2 py-1 pl-3 pr-1">
                <span className="text-sm text-neutral-800">
                  <strong>{formatVisitDate(dose.applied_at)}</strong>
                  {dose.source === "vet" && <span className="text-neutral-500"> · veterinario</span>}
                </span>
                {canWrite ? (
                  <button
                    type="button"
                    disabled={saving}
                    aria-label={`Quitar la aplicación del ${formatVisitDate(dose.applied_at)}`}
                    onClick={async () => {
                      if (!window.confirm("¿Quitar esta aplicación del historial?")) return;
                      const data = await send<ItemResponse>(`${base}/doses/${dose.id}`, "DELETE");
                      if (data) onChanged(data.item, "Aplicación quitada");
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                ) : (
                  <span className="h-11" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {canWrite && (
        <form
          className="space-y-4 border-t border-neutral-200 pt-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = await send<ItemResponse>(base, "PATCH", {
              name,
              last_applied_at: item.last_applied_at,
              next_due_at: next || null,
              notes: item.notes,
            });
            if (data) onChanged(data.item, "Cambios guardados");
          }}
        >
          <h3 className="text-sm font-black text-neutral-900">Editar</h3>
          <Field label="Nombre">
            <input
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={item.kind === "checkup" ? "Próxima cita" : "Próxima aplicación"} optional>
            <input type="date" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
          </Field>
          <FormError message={error} />
          {dirty && <SubmitButton saving={saving}>Guardar cambios</SubmitButton>}
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              if (!window.confirm(`¿Eliminar «${item.name}» y todo su historial?`)) return;
              if (await send(base, "DELETE")) onDeleted();
            }}
            className="min-h-11 w-full text-sm font-semibold text-red-700"
          >
            Eliminar este registro
          </button>
        </form>
      )}
    </div>
  );
}
