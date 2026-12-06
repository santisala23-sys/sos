/**
 * Publicación en Instagram desde la web (antes la hacía SOSme Studio en la Mac).
 * Token de usuario del sistema (IG_ACCESS_TOKEN, empieza con "EAA", no vence) por graph.facebook.com;
 * si es un token de inicio de sesión de Instagram ("IG…") va por graph.instagram.com (sin renovación automática).
 * En las pruebas, INSTAGRAM_API_BASE apunta a un Instagram simulado.
 */
const VERSION = "v27.0";

export function instagramConfigured(): boolean {
  return Boolean(process.env.IG_ACCESS_TOKEN?.trim());
}

const isFacebookToken = () => (process.env.IG_ACCESS_TOKEN ?? "").startsWith("EAA");
const apiBase = () =>
  process.env.INSTAGRAM_API_BASE ?? `https://${isFacebookToken() ? "graph.facebook.com" : "graph.instagram.com"}/${VERSION}`;

async function call(path: string, params: Record<string, string> = {}, method: "GET" | "POST" = "POST") {
  const token = process.env.IG_ACCESS_TOKEN!.trim();
  const url = `${apiBase()}/${path}`;
  const response =
    method === "GET"
      ? await fetch(`${url}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(25_000) })
      : await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(params),
          signal: AbortSignal.timeout(25_000),
        });
  const json = (await response.json().catch(() => ({}))) as any;
  if (!response.ok || json.error) throw new Error(`Instagram: ${json.error?.error_user_msg ?? json.error?.message ?? response.status}`);
  return json;
}

export async function instagramUserId(): Promise<string> {
  const fixed = process.env.IG_USER_ID?.trim();
  if (fixed) return fixed;
  if (isFacebookToken()) {
    const json = await call("me", { fields: "assigned_instagram_accounts" }, "GET");
    const id = json.assigned_instagram_accounts?.data?.[0]?.id;
    if (!id) throw new Error("El token no tiene ninguna cuenta de Instagram asignada");
    return String(id);
  }
  const json = await call("me", { fields: "user_id,username" }, "GET");
  return String((json.data?.[0] ?? json).user_id);
}

export type ContainerStatus = "FINISHED" | "IN_PROGRESS" | "ERROR";

export async function containerStatus(id: string): Promise<{ status: ContainerStatus; detail?: string }> {
  const { status_code, status } = await call(id, { fields: "status_code,status" }, "GET");
  if (status_code === "FINISHED") return { status: "FINISHED" };
  if (status_code === "ERROR" || status_code === "EXPIRED") return { status: "ERROR", detail: `${status_code}${status ? `: ${status}` : ""}` };
  return { status: "IN_PROGRESS" };
}

/** Espera hasta `deadline` (ms epoch). Devuelve false si Instagram sigue procesando. */
export async function waitContainer(id: string, deadline: number, intervalMs = 4000): Promise<boolean> {
  for (;;) {
    const { status, detail } = await containerStatus(id);
    if (status === "FINISHED") return true;
    if (status === "ERROR") throw new Error(`Instagram no pudo procesar el archivo (${detail})`);
    if (Date.now() + intervalMs > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export async function createImage(userId: string, url: string, extra: Record<string, string> = {}): Promise<string> {
  return (await call(`${userId}/media`, { image_url: url, ...extra })).id;
}

export async function createVideo(userId: string, url: string, extra: Record<string, string> = {}): Promise<string> {
  return (await call(`${userId}/media`, { video_url: url, ...extra })).id;
}

export async function createCarousel(userId: string, children: string[], caption: string): Promise<string> {
  return (await call(`${userId}/media`, { media_type: "CAROUSEL", children: children.join(","), caption })).id;
}

export async function publishContainer(userId: string, creationId: string): Promise<{ id: string; link: string }> {
  const { id } = await call(`${userId}/media_publish`, { creation_id: creationId });
  let link = "";
  try {
    link = (await call(id, { fields: "permalink" }, "GET")).permalink ?? "";
  } catch {}
  return { id, link };
}
