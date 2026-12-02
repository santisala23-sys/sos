"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { addToIso } from "@/lib/health-book";
import { cn } from "@/lib/utils/cn";

export const inputClass =
  "mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

export function Field({
  label,
  optional,
  children,
}: {
  label: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-neutral-800">
      {label}
      {optional && <span className="font-normal text-neutral-500"> (opcional)</span>}
      {children}
    </label>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
        active
          ? "border-teal-700 bg-teal-700 text-white"
          : "border-neutral-300 bg-white text-neutral-700",
      )}
    >
      {children}
    </button>
  );
}

const INTERVALS = [
  { label: "21 días", days: 21 },
  { label: "1 mes", months: 1 },
  { label: "3 meses", months: 3 },
  { label: "6 meses", months: 6 },
  { label: "1 año", months: 12 },
];

/** Próxima fecha: atajos calculados desde la aplicación, o a mano. */
export function NextDateField({
  label,
  from,
  value,
  onChange,
}: {
  label: string;
  from: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-neutral-800">
        {label}
        <span className="font-normal text-neutral-500"> (opcional)</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Chip active={!value} onClick={() => onChange("")}>
          Sin fecha
        </Chip>
        {from &&
          INTERVALS.map((interval) => {
            const date = addToIso(from, interval);
            return (
              <Chip key={interval.label} active={value === date} onClick={() => onChange(date)}>
                {interval.label}
              </Chip>
            );
          })}
      </div>
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}

export function SubmitButton({ saving, children }: { saving: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" variant="accent" disabled={saving} className="min-h-12 w-full gap-2">
      {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
