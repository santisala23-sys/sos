import { CM_STATES, type CmChanges, type CmMedia, type CmPieceData, type CmPublication, type CmState } from "@/lib/cm/types";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const PIECE_ID = /^[a-z0-9-]{1,160}$/;
const MONTH = /^\d{4}-\d{2}$/;
const DRIVE_ID = /^[A-Za-z0-9_-]{5,120}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function list(value: unknown, maxItems: number, maxLength: number): string[] {
  return Array.isArray(value)
    ? value.slice(0, maxItems).filter((v): v is string => typeof v === "string").map((v) => v.slice(0, maxLength))
    : [];
}

function driveId(value: unknown): string | null {
  return typeof value === "string" && DRIVE_ID.test(value) ? value : null;
}

/** Solo links de Instagram: se muestran como enlace en el panel. */
function instagramLink(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("https://www.instagram.com/") ? value.slice(0, 300) : undefined;
}

function publication(value: unknown): CmPublication {
  const raw = record(value);
  const out: CmPublication = {};
  const ig = record(raw.instagram);
  if (ig.estado === "publicando" || ig.estado === "publicada" || ig.estado === "error") {
    const historia = record(ig.historia);
    out.instagram = {
      estado: ig.estado,
      link: instagramLink(ig.link),
      error: text(ig.error, 500) || undefined,
      historia: raw.instagram && ig.historia
        ? { id: text(historia.id, 60) || undefined, error: text(historia.error, 500) || undefined }
        : undefined,
    };
  }
  const tiktok = record(raw.tiktok);
  if (tiktok.estado === "subir" || tiktok.estado === "subida") out.tiktok = { estado: tiktok.estado };
  if (record(raw.destacada).agregada === true) out.destacada = { agregada: true };
  return out;
}

export type SyncPiece = { id: string; month: string; data: CmPieceData; media: CmMedia };

export type SyncPayload = {
  pieces: SyncPiece[];
  guiones: Record<string, string>;
  applied: { id: string; rev: number }[];
};

function syncPiece(value: unknown): SyncPiece | null {
  const raw = record(value);
  const id = text(raw.id, 200);
  const month = text(raw.month, 7);
  if (!PIECE_ID.test(id) || !MONTH.test(month)) return null;
  const data = record(raw.data);
  const media = record(raw.media);
  const estado = CM_STATES.includes(data.estado as CmState) ? (data.estado as CmState) : "pendiente";
  return {
    id,
    month,
    data: {
      fecha: text(data.fecha, 16),
      tipo: text(data.tipo, 20),
      pilar: text(data.pilar, 40),
      tema: text(data.tema, 40),
      red: list(data.red, 4, 20),
      idea: text(data.idea, 1000),
      alt: text(data.alt, 1000),
      destacada: text(data.destacada, 60) || null,
      copy: text(data.copy, 2200),
      hashtags: list(data.hashtags, 30, 60),
      caption: text(data.caption, 4000),
      estado,
      comentario: text(data.comentario, 2000),
      avisos: list(data.avisos, 30, 500),
      publicacion: publication(data.publicacion),
    },
    media: {
      images: list(media.images, 12, 120).filter((v) => DRIVE_ID.test(v)),
      story: driveId(media.story),
      reel: driveId(media.reel),
      tiktok: driveId(media.tiktok),
    },
  };
}

export function parseSyncPayload(body: unknown): Result<SyncPayload> {
  const raw = record(body);
  if (!Array.isArray(raw.pieces) || raw.pieces.length > 2000) return { ok: false, error: "Faltan las piezas" };
  const pieces: SyncPiece[] = [];
  for (const item of raw.pieces) {
    const piece = syncPiece(item);
    if (!piece) return { ok: false, error: "Hay una pieza con id o mes inválido" };
    pieces.push(piece);
  }
  const guiones: Record<string, string> = {};
  for (const [month, md] of Object.entries(record(raw.guiones))) {
    if (MONTH.test(month)) guiones[month] = text(md, 60_000);
  }
  const applied = (Array.isArray(raw.applied) ? raw.applied : [])
    .map(record)
    .filter((a) => typeof a.id === "string" && Number.isInteger(a.rev))
    .map((a) => ({ id: a.id as string, rev: a.rev as number }));
  return { ok: true, data: { pieces, guiones, applied } };
}

export function isValidDateTime(value: string): boolean {
  if (!DATE_TIME.test(value)) return false;
  const [date, time] = value.split(" ");
  const parsed = new Date(`${date}T${time}:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${date}T${time}`);
}

/** Una acción hecha en el panel web. */
export function parseWebChange(body: unknown): Result<CmChanges> {
  const raw = record(body);
  switch (raw.action) {
    case "estado": {
      if (!CM_STATES.includes(raw.estado as CmState)) return { ok: false, error: "Estado inválido" };
      const comentario = typeof raw.comentario === "string" ? raw.comentario.trim() : "";
      if (comentario.length > 2000) return { ok: false, error: "El comentario es demasiado largo" };
      if (raw.estado === "cambios" && !comentario) return { ok: false, error: "Contá qué hay que cambiar" };
      return { ok: true, data: { estado: raw.estado as CmState, comentario } };
    }
    case "fecha": {
      const fecha = typeof raw.fecha === "string" ? raw.fecha : "";
      if (!isValidDateTime(fecha)) return { ok: false, error: "Fecha u hora inválida" };
      return { ok: true, data: { fecha } };
    }
    case "textos": {
      if (typeof raw.copy !== "string" || !Array.isArray(raw.hashtags)) return { ok: false, error: "Faltan el texto o los hashtags" };
      const copy = raw.copy.trim();
      const hashtags = raw.hashtags.map((h) => String(h).replace(/^#/, "").trim()).filter(Boolean);
      if (hashtags.length > 30) return { ok: false, error: "Instagram admite hasta 30 hashtags" };
      if (hashtags.some((h) => !/^[\p{L}\p{N}_]{1,60}$/u.test(h))) return { ok: false, error: "Los hashtags van sin espacios ni símbolos" };
      if (copy.length + hashtags.join(" #").length > 2150) return { ok: false, error: "Instagram admite hasta 2200 caracteres" };
      return { ok: true, data: { copy, hashtags } };
    }
    case "tiktok_subida":
      return { ok: true, data: { tiktok_subida: true } };
    case "destacada_agregada":
      return { ok: true, data: { destacada_agregada: true } };
    default:
      return { ok: false, error: "Acción inválida" };
  }
}
