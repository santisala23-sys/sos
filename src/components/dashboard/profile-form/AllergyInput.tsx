"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { addAllergies } from "@/lib/allergies";
import { fieldClass } from "@/components/dashboard/profile-form/FormSection";

type AllergyInputProps = {
  items: string[];
  onChange: (items: string[]) => void;
};

export function AllergyInput({ items, onChange }: AllergyInputProps) {
  const [draft, setDraft] = useState("");

  function commit() {
    if (!draft.trim()) return;
    onChange(addAllergies(items, draft));
    setDraft("");
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          onBlur={commit}
          className={fieldClass}
          placeholder="Ej: Penicilina"
          aria-label="Escribí una alergia"
          enterKeyHint="done"
          maxLength={120}
        />
        <button
          type="button"
          onClick={commit}
          className="flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-3.5 text-sm font-bold text-white hover:bg-violet-700"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Agregar
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item}
              className="flex max-w-full items-center gap-1 rounded-full border border-red-200 bg-red-50 py-1 pl-3 pr-1 text-sm font-semibold text-red-900"
            >
              <span className="min-w-0 break-words">{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((other) => other !== item))}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-red-100"
                aria-label={`Quitar ${item}`}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-neutral-500">
          Podés agregar varias. Si no tenés ninguna, dejalo vacío.
        </p>
      )}
    </div>
  );
}
