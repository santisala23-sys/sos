/**
 * Solo se aceptan direcciones de los servicios push reales (Chrome/Android, Firefox, Safari y Edge).
 * Sin esto, alguien podría registrar una URL propia y hacer que el servidor le mande pedidos.
 * PUSH_EXTRA_HOSTS (separados por coma) permite sumar hosts, por ejemplo en las pruebas.
 */
const ALLOWED = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

export function isAllowedPushEndpoint(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  const host = url.hostname.toLowerCase();
  const extra = (process.env.PUSH_EXTRA_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  return extra.includes(host) || ALLOWED.some((re) => re.test(host));
}
