"use client";

import { useCallback, useEffect, useState } from "react";
import { Bug, CheckCircle2, ClipboardList, Plus, Scale, Stethoscope, Syringe, CalendarCheck } from "lucide-react";
import type { PetPreventiveItem, PetVetVisit, PetWeightEntry, PreventiveKind, QrProfile } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { ShareWithVetButton } from "@/components/dashboard/ShareWithVetButton";
import { TutorVisitForm } from "@/components/dashboard/TutorVisitForm";
import { VetVisitsList } from "@/components/vet/VetVisitsList";
import { describePetAge } from "@/lib/utils/pet-age";
import { formatKg } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";
import { BottomSheet } from "./BottomSheet";
import { CalendarTab } from "./CalendarTab";
import { StatusSummary } from "./StatusSummary";
import { ApplyDoseForm, ItemDetail, NewItemForm } from "./PreventiveSheets";
import { WeightForm, WeightTab } from "./WeightTab";

type Tab = "calendar" | "visits" | "weight";

type Sheet =
  | { type: "menu" }
  | { type: "new"; kind: PreventiveKind }
  | { type: "apply"; itemId: string }
  | { type: "detail"; itemId: string }
  | { type: "visit" }
  | { type: "weight" }
  | null;

const NEW_TITLES: Record<PreventiveKind, string> = {
  vaccine: "Registrar vacuna",
  deworming: "Registrar desparasitación",
  checkup: "Registrar control o cita",
};

const MENU = [
  { label: "Vacuna", icon: Syringe, sheet: { type: "new", kind: "vaccine" } },
  { label: "Desparasitación", icon: Bug, sheet: { type: "new", kind: "deworming" } },
  { label: "Control o cita", icon: CalendarCheck, sheet: { type: "new", kind: "checkup" } },
  { label: "Visita al veterinario", icon: ClipboardList, sheet: { type: "visit" } },
  { label: "Peso", icon: Scale, sheet: { type: "weight" } },
] as const;

export function HealthBook({ profile, canWrite }: { profile: QrProfile; canWrite: boolean }) {
  const petId = profile.id;
  const [data, setData] = useState<{ visits: PetVetVisit[]; items: PetPreventiveItem[]; weights: PetWeightEntry[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("calendar");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [medicalRes, weightRes] = await Promise.all([
        fetch(`/api/qr-profiles/${petId}/medical-records`),
        fetch(`/api/qr-profiles/${petId}/weight-entries`),
      ]);
      const medical = await medicalRes.json();
      if (!medicalRes.ok) {
        setError(medical.error ?? "No se pudo cargar la libreta");
        return;
      }
      const weight = weightRes.ok ? await weightRes.json() : { entries: [] };
      setData({ visits: medical.visits ?? [], items: medical.preventive ?? [], weights: weight.entries ?? [] });
      setError(null);
    } catch {
      setError("Error de conexión");
    }
  }, [petId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const latestWeight = data?.weights[0]?.weight_kg ?? null;
  const facts = [
    profile.pet_breed,
    profile.pet_birth_date ? describePetAge(profile.pet_birth_date) : null,
    latestWeight != null ? `${formatKg(latestWeight)}\u00a0kg` : null,
  ].filter(Boolean);

  function upsertItem(item: PetPreventiveItem) {
    setData((prev) => {
      if (!prev) return prev;
      const exists = prev.items.some((row) => row.id === item.id);
      return { ...prev, items: exists ? prev.items.map((row) => (row.id === item.id ? item : row)) : [...prev.items, item] };
    });
  }

  function finish(message: string, nextTab?: Tab) {
    setSheet(null);
    setNotice(message);
    if (nextTab) setTab(nextTab);
  }

  const selected = sheet && "itemId" in sheet ? data?.items.find((item) => item.id === sheet.itemId) : undefined;

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "calendar", label: "Calendario", count: data?.items.length },
    { value: "visits", label: "Visitas", count: data?.visits.length },
    { value: "weight", label: "Peso" },
  ];

  return (
    <div className={cn("space-y-4", canWrite && "pb-24 sm:pb-0")}>
      <header className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 p-4 text-white shadow-lg shadow-teal-900/20">
        {profile.avatar_b64 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`data:${profile.avatar_mime ?? "image/jpeg"};base64,${profile.avatar_b64}`} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl font-black">
            {profile.beneficiary_name.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-teal-100">Libreta sanitaria</p>
          <h1 className="break-words text-2xl font-black leading-tight">{profile.beneficiary_name}</h1>
          {facts.length > 0 && <p className="mt-0.5 break-words text-sm text-teal-50">{facts.join(" · ")}</p>}
        </div>
      </header>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
          <button type="button" onClick={() => void load()} className="ml-2 font-bold underline">Reintentar</button>
        </div>
      )}

      {!data && !error && <div className="h-40 animate-pulse rounded-2xl bg-teal-50" aria-label="Cargando libreta" />}

      {data && (
        <>
          <StatusSummary
            items={data.items}
            petName={profile.beneficiary_name}
            canWrite={canWrite}
            onApply={(item) => setSheet({ type: "apply", itemId: item.id })}
            onOpen={(item) => setSheet({ type: "detail", itemId: item.id })}
          />

          {canWrite && (
            <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-neutral-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <Button type="button" variant="accent" onClick={() => setSheet({ type: "menu" })} className="min-h-12 gap-2">
                <Plus className="h-5 w-5" aria-hidden />
                Registrar
              </Button>
              <ShareWithVetButton petId={petId} petName={profile.beneficiary_name} label="QR veterinario" className="min-h-12 w-full" />
            </div>
          )}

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
            {tab === "calendar" && (
              <CalendarTab items={data.items} onOpen={(item) => setSheet({ type: "detail", itemId: item.id })} />
            )}
            {tab === "visits" && (
              <div className="space-y-3">
                {canWrite && (
                  <Button type="button" variant="secondary" onClick={() => setSheet({ type: "visit" })} className="min-h-12 w-full gap-2">
                    <Plus className="h-4 w-4" aria-hidden />
                    Cargar visita
                  </Button>
                )}
                <VetVisitsList
                  visits={data.visits}
                  petId={petId}
                  emptyLabel={canWrite ? "Todavía no hay visitas. Cargá una o mostrale el QR al veterinario." : "Todavía no hay visitas."}
                />
              </div>
            )}
            {tab === "weight" && (
              <WeightTab entries={data.weights} canWrite={canWrite} onAdd={() => setSheet({ type: "weight" })} />
            )}
          </div>
        </>
      )}

      {sheet?.type === "menu" && (
        <BottomSheet key="menu" title="¿Qué querés registrar?" onClose={() => setSheet(null)}>
          <ul className="space-y-2">
            {MENU.map((option) => (
              <li key={option.label}>
                <button
                  type="button"
                  onClick={() => setSheet(option.sheet)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-neutral-200 px-4 text-left font-bold text-neutral-900 active:bg-neutral-50"
                >
                  <option.icon className="h-5 w-5 text-teal-700" aria-hidden />
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}

      {data && sheet?.type === "new" && (
        <BottomSheet key={`new-${sheet.kind}`} title={NEW_TITLES[sheet.kind]} onClose={() => setSheet(null)}>
          <NewItemForm
            petId={petId}
            kind={sheet.kind}
            existing={data.items.filter((item) => item.kind === sheet.kind)}
            onPickExisting={(item) => setSheet({ type: "apply", itemId: item.id })}
            onSaved={(item) => {
              upsertItem(item);
              finish(`Guardado: ${item.name}`, "calendar");
            }}
          />
        </BottomSheet>
      )}

      {sheet?.type === "apply" && selected && (
        <BottomSheet key={`apply-${selected.id}`} title={selected.name} onClose={() => setSheet(null)}>
          <ApplyDoseForm
            petId={petId}
            item={selected}
            onSaved={(item) => {
              upsertItem(item);
              finish(`Aplicación registrada: ${item.name}`);
            }}
          />
        </BottomSheet>
      )}

      {sheet?.type === "detail" && selected && (
        <BottomSheet key={`detail-${selected.id}`} title={selected.name} onClose={() => setSheet(null)}>
          <ItemDetail
            petId={petId}
            item={selected}
            canWrite={canWrite}
            onApply={() => setSheet({ type: "apply", itemId: selected.id })}
            onChanged={(item, message) => {
              upsertItem(item);
              finish(message);
            }}
            onDeleted={() => {
              setData((prev) => prev && { ...prev, items: prev.items.filter((row) => row.id !== selected.id) });
              finish("Registro eliminado");
            }}
          />
        </BottomSheet>
      )}

      {data && sheet?.type === "visit" && (
        <BottomSheet key="visit" title="Nueva visita" onClose={() => setSheet(null)}>
          <TutorVisitForm
            petId={petId}
            open
            bare
            onOpenChange={(open) => !open && setSheet(null)}
            preventiveItems={data.items}
            onCreated={() => {
              finish("Visita agregada a la libreta", "visits");
              void load();
            }}
            onPreventiveAdded={upsertItem}
          />
        </BottomSheet>
      )}

      {sheet?.type === "weight" && (
        <BottomSheet key="weight" title="Anotar peso" onClose={() => setSheet(null)}>
          <WeightForm
            petId={petId}
            onSaved={(entry) => {
              setData((prev) => prev && { ...prev, weights: [entry, ...prev.weights] });
              finish("Peso anotado", "weight");
            }}
          />
        </BottomSheet>
      )}

      {!canWrite && data && (
        <p className="flex items-center gap-2 text-xs text-neutral-500">
          <Stethoscope className="h-4 w-4" aria-hidden />
          Estás viendo la libreta como tutor: solo el dueño puede cargar datos.
        </p>
      )}
    </div>
  );
}
