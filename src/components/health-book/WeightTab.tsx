"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { PetWeightEntry } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { formatKg } from "@/lib/health-book";
import { Field, FormError, inputClass, SubmitButton } from "./fields";
import { useSubmit } from "./useSubmit";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

function WeightChart({ entries }: { entries: PetWeightEntry[] }) {
  const points = entries
    .map((e) => ({ t: new Date(e.recorded_at).getTime(), kg: e.weight_kg }))
    .sort((a, b) => a.t - b.t);
  const kgs = points.map((p) => p.kg);
  const min = Math.min(...kgs);
  const max = Math.max(...kgs);
  const span = points[points.length - 1]!.t - points[0]!.t;
  // Si todo se cargó el mismo día, los puntos se reparten parejo.
  const x = (i: number) =>
    12 + 296 * (span > 86_400_000 ? (points[i]!.t - points[0]!.t) / span : i / (points.length - 1));
  const y = (kg: number) => (max === min ? 60 : 105 - ((kg - min) / (max - min)) * 90);
  const line = points.map((p, i) => `${x(i)},${y(p.kg)}`).join(" ");

  return (
    <figure className="rounded-2xl border border-neutral-200 bg-white p-3">
      <svg viewBox="0 0 320 120" className="block w-full" role="img" aria-label={`Evolución del peso, entre ${formatKg(min)} y ${formatKg(max)} kg`}>
        <polyline points={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.kg)} r="4" fill="#0f766e" />
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-neutral-500">
        <span>Mínimo {formatKg(min)} kg</span>
        <span>Máximo {formatKg(max)} kg</span>
      </figcaption>
    </figure>
  );
}

export function WeightTab({
  entries,
  canWrite,
  onAdd,
}: {
  entries: PetWeightEntry[];
  canWrite: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="space-y-3">
      {canWrite && (
        <Button type="button" variant="secondary" onClick={onAdd} className="min-h-12 w-full gap-2">
          <Plus className="h-4 w-4" aria-hidden />
          Anotar peso
        </Button>
      )}
      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 bg-white px-4 py-8 text-center text-sm text-neutral-600">
          Todavía no hay pesos anotados.
        </p>
      ) : (
        <>
          {entries.length > 1 && <WeightChart entries={entries} />}
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
            {entries.map((entry) => (
              <li key={entry.id} className="px-4 py-3">
                <p className="flex items-baseline justify-between gap-3">
                  <strong className="text-neutral-900">{formatKg(entry.weight_kg)} kg</strong>
                  <span className="text-sm text-neutral-600">{formatDate(entry.recorded_at)}</span>
                </p>
                {(entry.notes || entry.source === "vet") && (
                  <p className="mt-0.5 break-words text-xs text-neutral-500">
                    {[entry.source === "vet" ? entry.vet_name || "Veterinario" : null, entry.notes]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function WeightForm({
  petId,
  onSaved,
}: {
  petId: string;
  onSaved: (entry: PetWeightEntry) => void;
}) {
  const [kg, setKg] = useState("");
  const [notes, setNotes] = useState("");
  const { saving, error, send } = useSubmit();

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = await send<{ entry: PetWeightEntry }>(`/api/qr-profiles/${petId}/weight-entries`, "POST", {
          weight_kg: kg.replace(",", "."),
          notes,
        });
        if (data) onSaved(data.entry);
      }}
    >
      <Field label="Peso (kg)">
        <input required inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="Ej: 12,5" className={inputClass} />
      </Field>
      <Field label="Nota" optional>
        <input maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej: en la veterinaria" className={inputClass} />
      </Field>
      <FormError message={error} />
      <SubmitButton saving={saving}>Guardar peso</SubmitButton>
    </form>
  );
}
