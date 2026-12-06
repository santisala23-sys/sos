/** Cupón a partir del nombre: letras y números en mayúsculas, sin tildes. Ej: «Cata Pérez» → CATAPEREZ. */
export function couponFromName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return base.length >= 3 ? base : `${base}SOS`.slice(0, 12);
}

export function isValidCoupon(value: string): boolean {
  return /^[A-Z0-9]{3,20}$/.test(value);
}
