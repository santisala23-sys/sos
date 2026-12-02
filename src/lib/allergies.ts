/**
 * Las alergias se guardan en `qr_profiles.allergies`, una por línea.
 * El texto libre de perfiles anteriores se respeta: una línea es un ítem.
 */
export function parseAllergies(value: string | null | undefined): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatAllergies(items: string[]): string {
  return items.join("\n");
}

/** Suma lo escrito (puede traer varias separadas por coma) sin repetir. */
export function addAllergies(items: string[], input: string): string[] {
  const next = [...items];
  for (const raw of input.split(/[,;\n]/)) {
    const item = raw.trim();
    if (item && !next.some((other) => other.toLowerCase() === item.toLowerCase())) {
      next.push(item);
    }
  }
  return next;
}
