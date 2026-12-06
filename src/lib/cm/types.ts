/**
 * CM: las piezas se generan en la Mac (SOSme Studio) y se sincronizan con el admin.
 * La Mac manda el estado de cada pieza y los ids de sus archivos en Drive; lo que se
 * decide en la web queda como cambio pendiente hasta que la Mac lo aplica.
 */
export const CM_STATES = ["pendiente", "aprobada", "cambios", "rechazada"] as const;
export type CmState = (typeof CM_STATES)[number];

/** Lo que se muestra y filtra: una pieza ya subida es «Publicada», aunque siga marcada como aprobada. */
export const CM_STATUSES = ["pendiente", "aprobada", "publicada", "cambios", "rechazada"] as const;
export type CmStatus = (typeof CM_STATUSES)[number];

export const CM_STATUS_LABELS: Record<CmStatus, string> = {
  pendiente: "Pendiente",
  aprobada: "Por publicar",
  publicada: "Publicada",
  cambios: "Con cambios pedidos",
  rechazada: "Rechazada",
};

export type CmPublication = {
  instagram?: {
    estado: "publicando" | "publicada" | "error";
    link?: string;
    error?: string;
    historia?: { id?: string; error?: string; cuando?: string; creation_id?: string };
    /** Solo lo usa el publicador de la web. */
    id?: string;
    cuando?: string;
    desde?: string;
    intentos?: number;
    proximo_intento?: string;
    creation_id?: string;
  };
  tiktok?: { estado: "subir" | "subida" };
  destacada?: { agregada?: boolean };
};

export type CmPieceData = {
  fecha: string;
  tipo: string;
  pilar: string;
  tema: string;
  red: string[];
  idea: string;
  alt: string;
  destacada: string | null;
  copy: string;
  hashtags: string[];
  caption: string;
  estado: CmState;
  comentario: string;
  avisos: string[];
  publicacion: CmPublication;
};

/** Ids de archivos públicos en el Drive del equipo. */
export type CmMedia = {
  images: string[];
  story: string | null;
  reel: string | null;
  tiktok: string | null;
};

export type CmChanges = {
  estado?: CmState;
  comentario?: string;
  fecha?: string;
  copy?: string;
  hashtags?: string[];
  tiktok_subida?: true;
  destacada_agregada?: true;
};

export type CmPiece = CmPieceData & {
  id: string;
  month: string;
  media: CmMedia;
  /** Hay decisiones de la web que la Mac todavía no aplicó. */
  waiting: boolean;
};

export function buildCaption(copy: string, hashtags: string[]): string {
  return [copy.trim(), hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" ")]
    .filter(Boolean)
    .join("\n\n");
}

export function cmStatus(data: CmPieceData): CmStatus {
  const published = data.red.includes("instagram")
    ? data.publicacion.instagram?.estado === "publicada"
    : data.publicacion.tiktok?.estado === "subida";
  return published ? "publicada" : data.estado;
}

export function isLockedByInstagram(data: CmPieceData): boolean {
  const state = data.publicacion.instagram?.estado;
  return state === "publicada" || state === "publicando";
}

/** Cómo queda la pieza con los cambios de la web que todavía no llegaron a la Mac. */
export function applyChanges(data: CmPieceData, changes: CmChanges | null): CmPieceData {
  if (!changes) return data;
  const next: CmPieceData = { ...data, publicacion: { ...data.publicacion } };
  if (!isLockedByInstagram(data)) {
    if (changes.fecha) next.fecha = changes.fecha;
    if (changes.copy !== undefined || changes.hashtags) {
      next.copy = changes.copy ?? data.copy;
      next.hashtags = changes.hashtags ?? data.hashtags;
      next.caption = data.tipo === "story" ? "" : buildCaption(next.copy, next.hashtags);
    }
    if (changes.estado) {
      next.estado = changes.estado;
      next.comentario = changes.comentario ?? "";
    }
  }
  if (changes.tiktok_subida) next.publicacion.tiktok = { estado: "subida" };
  if (changes.destacada_agregada) next.publicacion.destacada = { agregada: true };
  return next;
}

export function driveImageUrl(id: string, width = 1600): string {
  return `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`;
}

export function drivePreviewUrl(id: string): string {
  return `https://drive.google.com/file/d/${id}/preview`;
}

export function driveDownloadUrl(id: string): string {
  return `https://drive.google.com/uc?export=download&id=${id}`;
}
