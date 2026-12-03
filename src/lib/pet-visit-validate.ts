import { isUuid, isPreventiveKind, normalizeVisitTags } from "@/lib/pet-medical";
import { parseWeightKg } from "@/lib/pet-weight-validate";
import type { PreventiveKind, VisitTag } from "@/types/database";
import type { VisitAttachmentInput } from "@/lib/db/queries-pet-medical";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ATTACHMENTS = 3;

export type ParsedVisitBody = {
  visit_date: string;
  summary: string;
  indications: string;
  tags: VisitTag[];
  vet_name: string | null;
  vet_license: string | null;
  attachments: VisitAttachmentInput[];
  weight_kg: number | null;
};

function parseAttachments(raw: unknown):
  | { ok: true; files: VisitAttachmentInput[] }
  | { ok: false; error: string } {
  if (raw == null) return { ok: true, files: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Adjuntos inválidos" };
  }
  if (raw.length > MAX_ATTACHMENTS) {
    return { ok: false, error: `Máximo ${MAX_ATTACHMENTS} archivos por visita` };
  }

  const files: VisitAttachmentInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Adjunto inválido" };
    }
    const row = item as Record<string, unknown>;
    const filename =
      typeof row.filename === "string" ? row.filename.trim() : "";
    const mime = typeof row.mime === "string" ? row.mime.trim() : "";
    const data =
      typeof row.data === "string"
        ? row.data
        : typeof row.base64Data === "string"
          ? row.base64Data
          : "";
    if (!filename || !mime || !data) {
      return { ok: false, error: "Cada adjunto necesita nombre, tipo y datos" };
    }
    files.push({ filename, mime, base64Data: data });
  }
  return { ok: true, files };
}

export function parseVisitBody(
  body: unknown,
  options: { requireVetIdentity: boolean },
): { ok: true; data: ParsedVisitBody } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "JSON inválido" };
  }

  const raw = body as Record<string, unknown>;
  const visitDate =
    typeof raw.visit_date === "string" ? raw.visit_date.trim() : "";
  if (!DATE_RE.test(visitDate)) {
    return { ok: false, error: "Fecha inválida (usá YYYY-MM-DD)" };
  }

  const summary = typeof raw.summary === "string" ? raw.summary.trim() : "";
  if (summary.length < 3 || summary.length > 4000) {
    return {
      ok: false,
      error: "Contá qué se hizo en la visita (mínimo 3 caracteres)",
    };
  }

  const indications =
    typeof raw.indications === "string"
      ? raw.indications.trim().slice(0, 4000)
      : "";

  const tags = normalizeVisitTags(raw.tags);

  const vetName =
    typeof raw.vet_name === "string" ? raw.vet_name.trim() : "";
  const vetLicense =
    typeof raw.vet_license === "string" ? raw.vet_license.trim() : "";

  if (options.requireVetIdentity) {
    if (vetName.length < 2 || vetName.length > 120) {
      return { ok: false, error: "El nombre del veterinario es obligatorio" };
    }
    if (vetLicense.length < 2 || vetLicense.length > 60) {
      return { ok: false, error: "La matrícula es obligatoria" };
    }
  } else {
    if (vetName && (vetName.length < 2 || vetName.length > 120)) {
      return { ok: false, error: "Nombre del veterinario inválido" };
    }
    if (vetLicense && (vetLicense.length < 2 || vetLicense.length > 60)) {
      return { ok: false, error: "Matrícula inválida" };
    }
  }

  const attachments = parseAttachments(raw.attachments);
  if (!attachments.ok) return attachments;

  const weightRaw = raw.weight_kg;
  let weight_kg: number | null = null;
  if (weightRaw !== undefined && weightRaw !== null && weightRaw !== "") {
    weight_kg = parseWeightKg(weightRaw);
    if (weight_kg === null) {
      return { ok: false, error: "Peso inválido (usá un valor entre 0.1 y 200 kg)" };
    }
  }

  return {
    ok: true,
    data: {
      visit_date: visitDate,
      summary,
      indications,
      tags,
      vet_name: vetName || null,
      vet_license: vetLicense || null,
      attachments: attachments.files,
      weight_kg,
    },
  };
}

const DATE_OR_EMPTY = /^\d{4}-\d{2}-\d{2}$/;

export function parsePreventiveBody(
  body: unknown,
  options: { requireKind: boolean },
):
  | {
      ok: true;
      data: {
        id?: string;
        kind?: PreventiveKind;
        name: string;
        last_applied_at: string | null;
        next_due_at: string | null;
        notes: string;
      };
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "JSON inválido" };
  }
  const raw = body as Record<string, unknown>;
  const kind = raw.kind;
  if (options.requireKind) {
    if (!isPreventiveKind(kind)) {
      return {
        ok: false,
        error: "Tipo inválido (vacuna, desparasitación o cita)",
      };
    }
  } else if (kind !== undefined && !isPreventiveKind(kind)) {
    return { ok: false, error: "Tipo inválido" };
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 1 || name.length > 200) {
    return { ok: false, error: "El nombre es obligatorio" };
  }

  const lastRaw =
    typeof raw.last_applied_at === "string" ? raw.last_applied_at.trim() : "";
  const nextRaw =
    typeof raw.next_due_at === "string" ? raw.next_due_at.trim() : "";

  if (lastRaw && !DATE_OR_EMPTY.test(lastRaw)) {
    return { ok: false, error: "Fecha de aplicación inválida" };
  }
  if (nextRaw && !DATE_OR_EMPTY.test(nextRaw)) {
    return { ok: false, error: "Fecha de próxima dosis inválida" };
  }

  const notes =
    typeof raw.notes === "string" ? raw.notes.trim().slice(0, 1000) : "";

  const idRaw = typeof raw.id === "string" ? raw.id.trim() : "";
  const id = idRaw && isUuid(idRaw) ? idRaw : undefined;

  return {
    ok: true,
    data: {
      ...(id ? { id } : {}),
      ...(isPreventiveKind(kind) ? { kind } : {}),
      name,
      last_applied_at: lastRaw || null,
      next_due_at: nextRaw || null,
      notes,
    },
  };
}

function isCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function parseDoseBody(
  body: unknown,
):
  | { ok: true; data: { applied_at: string; next_due_at: string | null } }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "JSON inválido" };
  }
  const raw = body as Record<string, unknown>;
  const applied = typeof raw.applied_at === "string" ? raw.applied_at.trim() : "";
  const next = typeof raw.next_due_at === "string" ? raw.next_due_at.trim() : "";

  if (!isCalendarDate(applied)) {
    return { ok: false, error: "Fecha de aplicación inválida" };
  }
  // Un día de margen por la diferencia horaria con el servidor.
  const latest = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  if (applied > latest) {
    return { ok: false, error: "La fecha de aplicación no puede ser futura" };
  }
  if (next && !isCalendarDate(next)) {
    return { ok: false, error: "Fecha de próxima dosis inválida" };
  }
  if (next && next <= applied) {
    return { ok: false, error: "La próxima fecha tiene que ser posterior a la aplicación" };
  }
  return { ok: true, data: { applied_at: applied, next_due_at: next || null } };
}

export type VisitApplication = {
  id: string | null;
  kind: PreventiveKind;
  name: string;
  next_due_at: string | null;
};

const MAX_APPLICATIONS = 10;

/** Lo que el veterinario aplicó en la visita; viaja junto con ella. */
export function parseVisitApplications(
  body: unknown,
  visitDate: string,
): { ok: true; data: VisitApplication[] } | { ok: false; error: string } {
  const raw = (body as { applications?: unknown } | null)?.applications;
  if (raw == null) return { ok: true, data: [] };
  if (!Array.isArray(raw) || raw.length > MAX_APPLICATIONS) {
    return { ok: false, error: `Se pueden cargar hasta ${MAX_APPLICATIONS} aplicaciones por visita` };
  }

  const data: VisitApplication[] = [];
  for (const entry of raw) {
    const row = (entry ?? {}) as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!isPreventiveKind(row.kind) || name.length < 1 || name.length > 200) {
      return { ok: false, error: "Cada aplicación necesita tipo y nombre" };
    }
    const parsed = parseDoseBody({ applied_at: visitDate, next_due_at: row.next_due_at });
    if (!parsed.ok) return { ok: false, error: `${name}: ${parsed.error}` };
    const id = typeof row.id === "string" && isUuid(row.id) ? row.id : null;
    data.push({ id, kind: row.kind, name, next_due_at: parsed.data.next_due_at });
  }
  return { ok: true, data };
}

export type NextVisit = { id: string | null; reason: string; date: string };

/** La próxima visita que el veterinario deja programada. */
export function parseNextVisit(
  body: unknown,
  visitDate: string,
): { ok: true; data: NextVisit | null } | { ok: false; error: string } {
  const raw = (body as { next_visit?: unknown } | null)?.next_visit;
  if (raw == null) return { ok: true, data: null };
  const row = raw as Record<string, unknown>;
  const reason = typeof row.reason === "string" ? row.reason.trim() : "";
  const date = typeof row.date === "string" ? row.date.trim() : "";
  if (reason.length < 1 || reason.length > 200) {
    return { ok: false, error: "Contá el motivo de la próxima visita" };
  }
  // Ayer como piso: tolera la diferencia horaria con el servidor.
  const earliest = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (!isCalendarDate(date) || date <= visitDate || date < earliest) {
    return { ok: false, error: "La próxima visita tiene que ser en una fecha futura" };
  }
  const id = typeof row.id === "string" && isUuid(row.id) ? row.id : null;
  return { ok: true, data: { id, reason, date } };
}
