"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Plus, X } from "lucide-react";
import type { PetPreventiveItem, PetVetVisit, PetWeightEntry } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { describeDue } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";
import { BottomSheet } from "@/components/health-book/BottomSheet";
import { CalendarTab } from "@/components/health-book/CalendarTab";
import { StatusSummary } from "@/components/health-book/StatusSummary";
import { ItemDetail } from "@/components/health-book/PreventiveSheets";
import { WeightTab } from "@/components/health-book/WeightTab";
import { VetVisitsList } from "@/components/vet/VetVisitsList";
import { VetVisitForm } from "@/components/vet/VetVisitForm";

type Tab = "calendar" | "visits" | "weight";
type Sheet = { type: "visit"; itemId?: string } | { type: "detail"; itemId: string } | null;

const subscribe = () => () => {};
const noop = () => {};

export function VetBook({
  token,
  petName,
  items,
  visits,
  weights,
}: {
  token: string;
  petName: string;
  items: PetPreventiveItem[];
  visits: PetVetVisit[];
  weights: PetWeightEntry[];
}) {
  const router = useRouter();
  // Los vencimientos dependen de la fecha del dispositivo, no de la del servidor.
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  const [tab, setTab] = useState<Tab>("calendar");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [saved, setSaved] = useState<{ failed: string[]; scheduled: string | null } | null>(null);
  const dirty = useRef(false);
  const markDirty = useCallback(() => {
    dirty.current = true;
  }, []);

  function openVisit(itemId?: string) {
    dirty.current = false;
    setSaved(null);
    setSheet({ type: "visit", itemId });
  }

  function closeVisit() {
    if (dirty.current && !window.confirm("¿Descartar lo que cargaste en esta visita?")) return;
    setSheet(null);
  }

  if (!inBrowser) {
    return <div className="h-40 animate-pulse rounded-2xl bg-teal-50" aria-label="Cargando libreta" />;
  }

  const selected = sheet?.type === "detail" ? items.find((item) => item.id === sheet.itemId) : undefined;
  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "calendar", label: "Calendario", count: items.length },
    { value: "visits", label: "Visitas", count: visits.length },
    { value: "weight", label: "Peso" },
  ];

  return (
    <div className="space-y-4">
      {saved && (
        <div
          role="status"
          className={cn(
            "flex items-start gap-3 rounded-2xl border p-3 text-sm",
            saved.failed.length ? "border-amber-300 bg-amber-50 text-amber-950" : "border-emerald-200 bg-emerald-50 text-emerald-900",
          )}
        >
          {saved.failed.length ? (
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />
          )}
          <p className="min-w-0 flex-1 break-words">
            <strong className="block">Visita guardada. El tutor recibe un aviso.</strong>
            {saved.scheduled && <span className="block">Próxima visita: {saved.scheduled}.</span>}
            {saved.failed.length > 0 &&
              `No se pudo actualizar en el calendario: ${saved.failed.join(", ")}. Avisale al tutor para que lo marque en su libreta.`}
          </p>
          <button type="button" onClick={() => setSaved(null)} aria-label="Cerrar aviso" className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      <StatusSummary
        items={items}
        petName={petName}
        canWrite
        onApply={(item) => openVisit(item.id)}
        onOpen={(item) => setSheet({ type: "detail", itemId: item.id })}
      />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <Button type="button" variant="accent" onClick={() => openVisit()} className="min-h-12 w-full gap-2">
          <Plus className="h-5 w-5" aria-hidden />
          Registrar visita
        </Button>
      </div>

      <div role="tablist" aria-label="Secciones de la libreta" className="grid grid-cols-3 gap-1 rounded-2xl bg-neutral-200/70 p-1">
        {tabs.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={tab === option.value}
            onClick={() => setTab(option.value)}
            className={cn(
              "min-h-11 rounded-xl text-sm font-bold transition-colors",
              tab === option.value ? "bg-white text-teal-900 shadow-sm" : "text-neutral-600",
            )}
          >
            {option.label}
            {option.count ? <span className="ml-1 text-xs text-neutral-500">{option.count}</span> : null}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "calendar" && <CalendarTab items={items} onOpen={(item) => setSheet({ type: "detail", itemId: item.id })} />}
        {tab === "visits" && <VetVisitsList visits={visits} vetToken={token} emptyLabel="Todavía no hay visitas." />}
        {tab === "weight" && <WeightTab entries={weights} canWrite={false} onAdd={noop} />}
      </div>

      {selected && (
        <BottomSheet key={`detail-${selected.id}`} title={selected.name} onClose={() => setSheet(null)}>
          <div className="space-y-5">
            <p className="text-sm font-semibold text-neutral-800">{describeDue(selected)}</p>
            <ItemDetail petId="" item={selected} canWrite={false} onApply={noop} onChanged={noop} onDeleted={noop} />
            <Button type="button" variant="accent" onClick={() => openVisit(selected.id)} className="min-h-12 w-full">
              Registrar en una visita
            </Button>
          </div>
        </BottomSheet>
      )}

      {sheet?.type === "visit" && (
        <BottomSheet key="visit" title="Registrar visita" onClose={closeVisit}>
          <VetVisitForm
            token={token}
            items={items}
            initialItemId={sheet.itemId}
            onDirty={markDirty}
            onSaved={(failed, scheduled) => {
              setSheet(null);
              setSaved({ failed, scheduled });
              setTab("visits");
              window.scrollTo({ top: 0, behavior: "smooth" });
              router.refresh();
            }}
          />
        </BottomSheet>
      )}
    </div>
  );
}
