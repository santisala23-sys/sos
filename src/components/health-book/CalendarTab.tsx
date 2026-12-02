"use client";

import { useState } from "react";
import { Bug, ChevronRight, Stethoscope, Syringe } from "lucide-react";
import type { PetPreventiveItem, PreventiveKind } from "@/types/database";
import { formatVisitDate } from "@/lib/pet-medical";
import { describeDue, dueStatus, sortByDue } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";
import { Chip } from "./fields";

const FILTERS: { value: PreventiveKind | "all"; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "vaccine", label: "Vacunas" },
  { value: "deworming", label: "Desparasitación" },
  { value: "checkup", label: "Controles" },
];

export const KIND_ICONS = { vaccine: Syringe, deworming: Bug, checkup: Stethoscope };

export const STATUS_TEXT = {
  overdue: "text-red-700",
  soon: "text-amber-800",
  later: "text-neutral-700",
  none: "text-neutral-500",
};

export function CalendarTab({
  items,
  onOpen,
}: {
  items: PetPreventiveItem[];
  onOpen: (item: PetPreventiveItem) => void;
}) {
  const [filter, setFilter] = useState<PreventiveKind | "all">("all");
  const visible = sortByDue(items.filter((item) => filter === "all" || item.kind === filter));

  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((option) => (
          <Chip key={option.value} active={filter === option.value} onClick={() => setFilter(option.value)}>
            {option.label}
          </Chip>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 bg-white px-4 py-8 text-center text-sm text-neutral-600">
          Todavía no hay nada cargado acá.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => {
            const Icon = KIND_ICONS[item.kind];
            const status = dueStatus(item);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 text-left shadow-sm active:bg-neutral-50"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-bold text-neutral-900">{item.name}</span>
                    <span className={cn("block text-sm font-semibold", STATUS_TEXT[status])}>
                      {describeDue(item)}
                    </span>
                    <span className="block text-xs text-neutral-500">
                      {item.last_applied_at
                        ? `Última: ${formatVisitDate(item.last_applied_at)}`
                        : "Sin aplicaciones todavía"}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-neutral-400" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
