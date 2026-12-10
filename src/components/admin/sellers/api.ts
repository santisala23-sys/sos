import type { AdminContentRequest } from "@/lib/db/queries-sellers";

export type Person = {
  id: string;
  name: string;
  active: boolean;
  team: boolean;
  last_seen_at: string | null;
  pending: number;
  waiting: number;
  published: number;
};

export type Video = {
  request: AdminContentRequest;
  item: AdminContentRequest["assignments"][number];
};

export async function call<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Algo salió mal");
  return data;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Algo salió mal");
