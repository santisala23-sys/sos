import { describePetAge, formatPetBirthDate } from "@/lib/utils/pet-age";

function formatWeightKg(kg: number): string {
  const rounded = Math.round(kg * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/** Resumen compacto para la cabecera de la vista veterinario. */
export function PetClinicalSummary({
  breed,
  birthDate,
  latestWeightKg,
}: {
  breed: string | null;
  birthDate: string | null;
  latestWeightKg: number | null;
}) {
  const ageLabel = birthDate ? describePetAge(birthDate) : null;
  const hasAny = breed?.trim() || birthDate || latestWeightKg != null;
  if (!hasAny) return null;

  return (
    <dl className="grid gap-2 border-b border-neutral-100 px-6 py-4 text-sm sm:grid-cols-3">
      {breed?.trim() ? (
        <div>
          <dt className="font-semibold text-neutral-600">Raza</dt>
          <dd className="mt-0.5 text-neutral-800">{breed}</dd>
        </div>
      ) : null}
      {birthDate ? (
        <div>
          <dt className="font-semibold text-neutral-600">Edad</dt>
          <dd className="mt-0.5 text-neutral-800">
            {ageLabel ?? formatPetBirthDate(birthDate)}
          </dd>
        </div>
      ) : null}
      {latestWeightKg != null ? (
        <div>
          <dt className="font-semibold text-neutral-600">Último peso</dt>
          <dd className="mt-0.5 text-neutral-800">
            {formatWeightKg(latestWeightKg)} kg
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
