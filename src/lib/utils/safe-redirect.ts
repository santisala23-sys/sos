const BASE = "http://interno.invalid";

/**
 * Devuelve la ruta solo si es interna. Rechaza "//otro.com", "/\otro.com",
 * URLs absolutas y caracteres de control.
 */
export function safeRedirectPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.length > 500) return null;
  if (/[\\\u0000-\u001f]/.test(value)) return null;
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function withRedirect(href: string, redirect: string | null | undefined): string {
  const safe = safeRedirectPath(redirect);
  if (!safe) return href;
  return `${href}${href.includes("?") ? "&" : "?"}redirect=${encodeURIComponent(safe)}`;
}
