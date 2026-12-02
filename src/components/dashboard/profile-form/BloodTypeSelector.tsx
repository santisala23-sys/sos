import { BLOOD_TYPES } from "@/lib/blood-types";
import { cn } from "@/lib/utils/cn";

type BloodTypeSelectorProps = {
  /** Cadena vacía = "No sé" (no se muestra en el perfil público). */
  value: string;
  onChange: (value: string) => void;
};

export function BloodTypeSelector({ value, onChange }: BloodTypeSelectorProps) {
  const options = [
    ...BLOOD_TYPES.map((type) => ({ value: type as string, label: type as string })),
    { value: "", label: "No sé" },
  ];

  return (
    <div role="radiogroup" aria-label="Tipo de sangre" className="grid grid-cols-4 gap-2">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-12 rounded-xl border-2 text-base font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
              option.value === "" && "col-span-4",
              selected
                ? "border-violet-600 bg-violet-600 text-white"
                : "border-neutral-200 bg-white text-neutral-800 hover:border-violet-300",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
