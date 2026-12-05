import { cn } from "@/lib/utils/cn";
import type { HolderRelation } from "@/types/database";

const OPTIONS: { value: HolderRelation; title: string; body: string }[] = [
  {
    value: "self",
    title: "Yo",
    body: "Es tu perfil. Podés sumar tutores que reciban tus avisos.",
  },
  {
    value: "other",
    title: "Otra persona",
    body: "Vos sos su tutor: administrás el perfil y recibís los avisos. Ej: tu hijo, tu mamá, tu abuelo.",
  },
];

type HolderSelectorProps = {
  value: HolderRelation | null;
  onChange: (value: HolderRelation) => void;
};

export function HolderSelector({ value, onChange }: HolderSelectorProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-black text-neutral-900">¿Para quién es este QR?</legend>
      <div className="mt-3 grid gap-3">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3.5 transition-colors",
              value === option.value
                ? "border-violet-600 bg-violet-50"
                : "border-neutral-200 bg-white hover:border-violet-300",
            )}
          >
            <input
              type="radio"
              name="holder_relation"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 h-4 w-4 shrink-0 border-neutral-300 text-violet-600 accent-violet-600 focus:ring-violet-500"
            />
            <span className="min-w-0">
              <span className="block font-bold text-neutral-900">{option.title}</span>
              <span className="mt-0.5 block text-sm leading-snug text-neutral-600">
                {option.body}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
