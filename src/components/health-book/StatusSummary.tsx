"use client";

import { CheckCircle2, Syringe } from "lucide-react";
import type { PetPreventiveItem } from "@/types/database";
import { PREVENTIVE_KIND_LABELS } from "@/lib/pet-medical";
import { applyActionLabel, describeDue, dueStatus, sortByDue } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";
import { KIND_ICONS, STATUS_TEXT } from "./CalendarTab";

/** Lo primero que se ve: qué está vencido o por vencer. */
export function StatusSummary({
  items,
  petName,
  canWrite,
  onApply,
  onOpen,
}: {
  items: PetPreventiveItem[];
  petName: string;
  canWrite: boolean;
  onApply: (item: PetPreventiveItem) => void;
  onOpen: (item: PetPreventiveItem) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="flex gap-3 rounded-2xl border border-teal-200 bg-white p-4">
        <Syringe className="h-6 w-6 shrink-0 text-teal-700" aria-hidden />
        <p className="text-sm text-neutral-700">
          <strong className="block text-base text-neutral-900">Empezá la libreta de {petName}</strong>
          {canWrite
            ? "Tocá «Registrar» para cargar la primera vacuna, desparasitación o control."
            : "Todavía no hay vacunas ni controles cargados."}
        </p>
      </div>
    );
  }

  const sorted = sortByDue(items);
  const urgent = sorted.filter((item) => ["overdue", "soon"].includes(dueStatus(item)));

  if (urgent.length === 0) {
    const next = sorted.find((item) => item.next_due_at);
    return (
      <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700" aria-hidden />
        <p className="min-w-0 break-words text-sm text-emerald-900">
          <strong className="block text-base">{petName} está al día</strong>
          {next ? `Lo próximo: ${next.name}. ${describeDue(next)}.` : "No hay fechas programadas."}
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Para hacer" className="space-y-2">
      <h2 className="text-sm font-black text-neutral-900">Para hacer ({urgent.length})</h2>
      {urgent.map((item) => {
        const status = dueStatus(item);
        const Icon = KIND_ICONS[item.kind];
        return (
          <article
            key={item.id}
            className={cn(
              "rounded-2xl border-2 p-3",
              status === "overdue" ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50",
            )}
          >
            <button type="button" onClick={() => onOpen(item)} className="flex w-full items-start gap-3 text-left">
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", STATUS_TEXT[status])} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block break-words font-bold text-neutral-900">{item.name}</span>
                <span className={cn("block text-sm font-semibold", STATUS_TEXT[status])}>
                  {describeDue(item)}
                </span>
                <span className="block text-xs text-neutral-600">{PREVENTIVE_KIND_LABELS[item.kind]}</span>
              </span>
            </button>
            {canWrite && (
              <button
                type="button"
                onClick={() => onApply(item)}
                className="mt-2 min-h-11 w-full rounded-xl border border-neutral-300 bg-white text-sm font-bold text-neutral-900 active:bg-neutral-100"
              >
                {applyActionLabel(item.kind)}
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}
