/**
 * Sugerencias de direcciones para el envío, con el servicio oficial Georef (datos.gob.ar):
 * es gratuito, no pide clave y solo cubre Argentina.
 */
const GEOREF_URL = "https://apis.datos.gob.ar/georef/api";
const CABA_PROVINCE_ID = "02";

export type AddressZone = "caba" | "resto";
/** Sin coordenadas cuando Georef conoce la calle pero no puede ubicar esa altura. */
export type AddressSuggestion = { label: string; lat: number | null; lon: number | null };

type GeorefAddress = {
  calle?: { nombre?: string | null };
  altura?: { valor?: number | string | null };
  departamento?: { nombre?: string | null };
  localidad_censal?: { nombre?: string | null };
  provincia?: { id?: string | null; nombre?: string | null };
  ubicacion?: { lat?: number | null; lon?: number | null };
};

const LOWERCASE_WORDS = new Set(["de", "del", "la", "las", "los", "y", "el"]);

function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((word, i) => (i > 0 && LOWERCASE_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

type GeorefPlace = Pick<GeorefAddress, "departamento" | "localidad_censal" | "provincia">;

function buildLabel(street: string, number: number | string, source: GeorefPlace): string {
  const isCaba = source.provincia?.id === CABA_PROVINCE_ID;
  const locality = source.localidad_censal?.nombre;
  const district = source.departamento?.nombre;
  const place = isCaba
    ? ["CABA"]
    : [locality, district && district !== locality ? `partido/depto. ${district}` : null, source.provincia?.nombre];
  return [`${titleCase(street)} ${number}`, ...place.filter(Boolean)].join(", ");
}

export function toSuggestion(address: GeorefAddress): AddressSuggestion | null {
  const street = address.calle?.nombre;
  const number = address.altura?.valor;
  const lat = address.ubicacion?.lat;
  const lon = address.ubicacion?.lon;
  if (!street || !number || typeof lat !== "number" || typeof lon !== "number") return null;
  return { label: buildLabel(street, number, address), lat, lon };
}

type GeorefStreet = GeorefPlace & {
  nombre?: string | null;
  altura?: { inicio?: { derecha?: number; izquierda?: number }; fin?: { derecha?: number; izquierda?: number } };
};

function hasNumber(street: GeorefStreet, number: number): boolean {
  const end = Math.max(street.altura?.fin?.derecha ?? 0, street.altura?.fin?.izquierda ?? 0);
  return end > 0 && number <= end;
}

async function query<T>(resource: "direcciones" | "calles", params: Record<string, string>): Promise<T[]> {
  const url = `${GEOREF_URL}/${resource}?${new URLSearchParams({ ...params, max: "20" })}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) return [];
  const data = (await res.json()) as Record<string, T[] | undefined>;
  return data[resource] ?? [];
}

/** Respaldo: calles cuya numeración llega hasta la altura escrita. */
async function streetSuggestions(text: string, province: Record<string, string>) {
  const match = text.match(/^(.*\D)\s+(\d{1,5})$/);
  if (!match) return [];
  const number = Number(match[2]);
  const streets = await query<GeorefStreet>("calles", { ...province, nombre: match[1].trim() });
  return streets
    .filter((s) => s.nombre && hasNumber(s, number))
    .map((s) => ({ source: s, suggestion: { label: buildLabel(s.nombre!, number, s), lat: null, lon: null } }));
}

/** «Mitre 500, Avellaneda»: lo que sigue a la coma acota por partido o localidad. */
export async function searchAddresses(text: string, zone: AddressZone): Promise<AddressSuggestion[]> {
  const [head, ...rest] = text.split(",");
  const street = head.trim();
  const place = rest.join(",").trim();
  if (street.length < 4 || !/\d/.test(street)) return [];

  const province: Record<string, string> = zone === "caba" ? { provincia: CABA_PROVINCE_ID } : {};
  const base = { ...province, direccion: street };

  let found: GeorefAddress[] = [];
  if (zone === "resto" && place) {
    found = await query<GeorefAddress>("direcciones", { ...base, departamento: place });
    if (!found.length) found = await query<GeorefAddress>("direcciones", { ...base, localidad: place });
  }
  if (!found.length) found = await query<GeorefAddress>("direcciones", base);

  let results: { source: GeorefPlace; suggestion: AddressSuggestion | null }[] = found.map((a) => ({
    source: a,
    suggestion: toSuggestion(a),
  }));
  if (!results.length) results = await streetSuggestions(street, province);

  const seen = new Set<string>();
  return results
    .filter(({ source }) => zone === "caba" || source.provincia?.id !== CABA_PROVINCE_ID)
    .flatMap(({ suggestion }) => {
      if (!suggestion || seen.has(suggestion.label)) return [];
      seen.add(suggestion.label);
      return [suggestion];
    })
    .slice(0, 6);
}
