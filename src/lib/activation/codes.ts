import { getAppUrl } from "@/lib/utils/app-url";
import { generateOpaqueSlug } from "@/lib/utils/slug";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeActivationCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Acepta el código escrito o el enlace completo que trae el QR. */
export function parseActivationInput(input: string): string {
  const fromUrl = /\/activar\/([^/?#\s]+)/i.exec(input);
  return normalizeActivationCode(fromUrl ? fromUrl[1] : input);
}

export function generateActivationCode(length = 8): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function generateProductSlug(_prefix?: string): string {
  return generateOpaqueSlug(21);
}

export function getActivationUrl(code: string): string {
  return `${getAppUrl()}/activar/${normalizeActivationCode(code)}`;
}
