import "server-only";

/**
 * Subida de archivos de los vendedores al Drive del equipo.
 * Usa el mismo cliente OAuth que SOSme Studio (permiso drive.file: solo ve lo que crea).
 * El navegador sube directo a Drive con una sesión reanudable: los videos no pasan por Vercel.
 */

const FOLDER_NAME = "SOSme · vendedores";

let cachedToken: { value: string; expiresAt: number } | null = null;
let cachedFolderId: string | null = null;

const apiBase = () => process.env.GOOGLE_API_BASE ?? "https://www.googleapis.com";
const tokenUrl = () => process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token";

export function isDriveConfigured(): boolean {
  return Boolean(
    process.env.DRIVE_CLIENT_ID && process.env.DRIVE_CLIENT_SECRET && process.env.DRIVE_REFRESH_TOKEN,
  );
}

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const res = await fetch(tokenUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.DRIVE_CLIENT_ID ?? "",
      client_secret: process.env.DRIVE_CLIENT_SECRET ?? "",
      refresh_token: process.env.DRIVE_REFRESH_TOKEN ?? "",
      grant_type: "refresh_token",
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
  if (!res.ok || !json.access_token) throw new Error(`Google Drive rechazó el permiso (${res.status})`);
  cachedToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
}

async function drive(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${apiBase()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...(init.headers ?? {}) },
  });
}

async function folderId(): Promise<string> {
  if (process.env.DRIVE_FOLDER_ID) return process.env.DRIVE_FOLDER_ID;
  if (cachedFolderId) return cachedFolderId;
  const query = encodeURIComponent(
    `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const found = await drive(`/drive/v3/files?q=${query}&fields=files(id)`);
  const list = (await found.json().catch(() => ({}))) as { files?: { id: string }[] };
  if (list.files?.[0]) return (cachedFolderId = list.files[0].id);

  const created = await drive("/drive/v3/files?fields=id", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  const folder = (await created.json().catch(() => ({}))) as { id?: string };
  if (!created.ok || !folder.id) throw new Error(`No se pudo crear la carpeta en Drive (${created.status})`);
  return (cachedFolderId = folder.id);
}

/** Abre una sesión de subida reanudable. El navegador hace el PUT del archivo a la URL devuelta. */
export async function startResumableUpload(params: {
  name: string;
  mime: string;
  size: number;
  origin: string;
}): Promise<string> {
  const res = await drive("/upload/drive/v3/files?uploadType=resumable&fields=id", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": params.mime,
      "X-Upload-Content-Length": String(params.size),
      // Con el origen, Drive deja que el navegador suba directo desde el sitio.
      Origin: params.origin,
    },
    body: JSON.stringify({ name: params.name, parents: [await folderId()] }),
  });
  const location = res.headers.get("location");
  if (!res.ok || !location) throw new Error(`Drive no abrió la subida (${res.status})`);
  return location;
}

/** Confirma que el archivo existe en nuestra carpeta y lo deja visible con el link, como las piezas de CM. */
export async function finalizeUpload(fileId: string): Promise<{ mime: string; size: number | null } | null> {
  const res = await drive(
    `/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,mimeType,size,parents,trashed`,
  );
  if (!res.ok) return null;
  const file = (await res.json().catch(() => ({}))) as {
    id?: string;
    mimeType?: string;
    size?: string;
    parents?: string[];
    trashed?: boolean;
  };
  if (!file.id || file.trashed || !file.parents?.includes(await folderId())) return null;

  const shared = await drive(`/drive/v3/files/${encodeURIComponent(fileId)}/permissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "reader", type: "anyone" }),
  });
  if (!shared.ok) throw new Error(`No se pudo compartir el archivo (${shared.status})`);
  return { mime: file.mimeType ?? "", size: file.size ? Number(file.size) : null };
}

/** Acepta un id suelto o un link de Drive (/file/d/ID/…, ?id=ID). */
export function parseDriveId(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  const fromUrl = /\/d\/([A-Za-z0-9_-]{10,})/.exec(text) ?? /[?&]id=([A-Za-z0-9_-]{10,})/.exec(text);
  const id = fromUrl?.[1] ?? text;
  return /^[A-Za-z0-9_-]{10,120}$/.test(id) ? id : null;
}

/**
 * Baja una pieza compartida «con el link» para dársela al vendedor desde nuestro dominio
 * (el navegador no puede leerla directo de Drive por CORS). Acepta Range para que el video avance.
 */
export async function fetchPublicFile(fileId: string, range: string | null): Promise<Response> {
  const base = process.env.GOOGLE_DOWNLOAD_BASE ?? "https://drive.google.com";
  return fetch(`${base}/uc?export=download&id=${encodeURIComponent(fileId)}`, {
    headers: range ? { Range: range } : undefined,
    redirect: "follow",
  });
}
