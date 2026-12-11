"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminUi } from "@/components/admin/adminUi";
import { call, errorText, type Person } from "@/components/admin/sellers/api";
import { VIDEO_SCRIPTS } from "@/lib/sellers/scripts";
import { cn } from "@/lib/utils/cn";

const OWN = "propio";

export function NewVideoForm({ people, onCreated, onCancel }: {
  people: Person[];
  onCreated: () => Promise<void>;
  onCancel: () => void;
}) {
  const [scriptKey, setScriptKey] = useState(VIDEO_SCRIPTS[0]!.key);
  const [title, setTitle] = useState("");
  const [lines, setLines] = useState<string[]>([""]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const script = VIDEO_SCRIPTS.find((s) => s.key === scriptKey);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await call("/api/admin/content-requests", "POST", {
        title: script?.title ?? title,
        intro: script?.intro ?? "",
        kind: "video",
        suggestedDate: date || null,
        steps: script?.steps ?? lines.map((line) => ({ title: line, instruction: "" })),
        sellerIds: chosen,
      });
      await onCreated();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={cn(adminUi.card, "space-y-4")}>
      <p className={adminUi.sectionTitle}>Nuevo video</p>

      <label className="block space-y-1">
        <span className={adminUi.label}>Guion</span>
        <select className={cn(adminUi.inputPlain, "w-full")} value={scriptKey} onChange={(e) => setScriptKey(e.target.value)}>
          {VIDEO_SCRIPTS.map((s) => <option key={s.key} value={s.key}>{s.label ?? s.title}</option>)}
          <option value={OWN}>Escribir uno nuevo</option>
        </select>
      </label>

      {script ? (
        <ol className="list-decimal space-y-1 rounded-2xl bg-celeste/30 p-3 pl-8 text-sm text-petroleo">
          {script.steps.map((step) => <li key={step.title}>{step.title}{step.instruction.startsWith("«") && <span className="block text-petroleo/70">{step.instruction}</span>}</li>)}
        </ol>
      ) : (
        <div className="space-y-2">
          <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Título del video" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          {lines.map((line, i) => (
            <div key={i} className="flex gap-2">
              <input
                className={cn(adminUi.inputPlain, "flex-1")}
                placeholder={`Corte ${i + 1}: qué hay que decir o hacer`}
                value={line}
                onChange={(e) => setLines((c) => c.map((l, index) => (index === i ? e.target.value : l)))}
                maxLength={120}
                required
              />
              {lines.length > 1 && (
                <button type="button" aria-label={`Quitar corte ${i + 1}`} className="text-neutral-500 hover:text-red-700" onClick={() => setLines((c) => c.filter((_, index) => index !== i))}>
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {lines.length < 20 && (
            <button type="button" className={adminUi.editBtn} onClick={() => setLines((c) => [...c, ""])}>
              <Plus className="h-3.5 w-3.5" />
              Agregar corte
            </button>
          )}
        </div>
      )}

      <div>
        <p className={adminUi.label}>Quién lo graba</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {people.filter((p) => p.active).map((person) => {
            const on = chosen.includes(person.id);
            return (
              <button
                key={person.id}
                type="button"
                aria-pressed={on}
                className={on ? adminUi.subTabActive : cn(adminUi.subTabInactive, "border border-petroleo/15")}
                onClick={() => setChosen((c) => (on ? c.filter((id) => id !== person.id) : [...c, person.id]))}
              >
                {person.name}{person.team ? " · equipo" : ""}
              </button>
            );
          })}
          {people.every((p) => !p.active) && <span className="text-sm text-neutral-500">Primero sumá a alguien en «Personas».</span>}
        </div>
      </div>

      <label className="block space-y-1">
        <span className={adminUi.label}>Para cuándo (opcional)</span>
        <input type="date" className={adminUi.inputPlain} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>

      {error && <p className={adminUi.alertError}>{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy || chosen.length === 0} className={adminUi.primaryBtn}>Crear video</button>
        <button type="button" className={adminUi.secondaryBtn} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}
