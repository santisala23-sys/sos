"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Play, X } from "lucide-react";
import { isInPeriod, weekStart, type CmPeriod } from "@/lib/cm/dates";
import {
  CM_STATUSES,
  CM_STATUS_LABELS,
  cmStatus,
  driveDownloadUrl,
  driveImageUrl,
  drivePreviewUrl,
  isLockedByInstagram,
  type CmPiece,
  type CmStatus,
} from "@/lib/cm/types";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import { AdminBadge, AdminEmptyState, AdminLoading, AdminSubTabs } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";

type Overview = {
  pieces: CmPiece[];
  guiones: Record<string, string>;
  today: string;
  connected: boolean;
  lastSyncAt: string | null;
  stale: boolean;
  waiting: number;
};

type View = "piezas" | "guiones" | "destacadas" | "conexion";
type Filter = CmStatus | "todas";

const TYPES: Record<string, string> = { post: "Post", carrusel: "Carrusel", story: "Story", reel: "Reel" };
const PILLARS: Record<string, string> = {
  mascotas: "Mascotas",
  personas: "Personas",
  "como-funciona": "Cómo funciona",
  producto: "Producto",
  prevencion: "Prevención",
};
const STATUS_TONE = { pendiente: "amber", aprobada: "violet", publicada: "green", cambios: "amber", rechazada: "red" } as const;

/** Las fechas de las piezas están en hora de Argentina. */
const toDate = (fecha: string) => new Date(`${fecha.replace(" ", "T")}:00-03:00`);

function dateLabel(fecha: string): string {
  if (!fecha) return "Sin fecha";
  const [day, time] = fecha.split(" ");
  const label = new Date(`${day}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  return time ? `${label} · ${time}` : label;
}

function monthLabel(month: string): string {
  const label = new Date(`${month}-15T12:00:00`).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function weekLabel(fecha: string): string {
  if (!fecha) return "Sin fecha";
  const day = new Date(`${weekStart(fecha.slice(0, 10))}T12:00:00`);
  return `Semana del ${day.toLocaleDateString("es-AR", { day: "numeric", month: "long" })}`;
}

/** El reproductor de Drive necesita unos 360 px de ancho: se abre grande, encima de la pantalla. */
function VideoViewer({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-petroleo/90 p-2" onClick={onClose}>
      <button type="button" autoFocus onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-crema px-4 py-2 text-sm font-medium text-petroleo">
        <X className="h-4 w-4" aria-hidden />
        Cerrar
      </button>
      <div className="h-[min(82dvh,720px)] w-[min(100%,405px)] overflow-hidden rounded-2xl bg-black" onClick={(e) => e.stopPropagation()}>
        <iframe src={drivePreviewUrl(id)} title={title} allow="autoplay; fullscreen" allowFullScreen className="h-full w-full" />
      </div>
    </div>,
    document.body,
  );
}

function VideoThumb({ id, title, poster }: { id: string; title: string; poster?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <figure className="w-44 shrink-0">
      <button type="button" onClick={() => setOpen(true)} aria-label={`Ver video de ${title}`} className="relative flex aspect-[9/16] w-full items-center justify-center overflow-hidden rounded-2xl bg-petroleo text-crema">
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={driveImageUrl(poster, 500)} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-petroleo/80">
          <Play className="h-7 w-7" aria-hidden />
        </span>
      </button>
      <figcaption className="mt-1 text-center text-xs text-neutral-500">{title}</figcaption>
      {open && <VideoViewer id={id} title={title} onClose={close} />}
    </figure>
  );
}

function Media({ piece }: { piece: CmPiece }) {
  const { media } = piece;
  if (piece.tipo === "reel") {
    if (!media.reel && !media.tiktok) return <p className="text-sm text-neutral-500">Sin video todavía</p>;
    return (
      <div className="flex gap-3 overflow-x-auto pb-1">
        {media.reel && <VideoThumb id={media.reel} title="Instagram" poster={media.images[0]} />}
        {media.tiktok && <VideoThumb id={media.tiktok} title="TikTok" poster={media.images[0]} />}
      </div>
    );
  }
  if (!media.images.length) return <p className="text-sm text-neutral-500">Sin imágenes todavía</p>;
  const images = [...media.images.map((id, i) => ({ id, label: `Slide ${i + 1}` })), ...(media.story ? [{ id: media.story, label: "Story" }] : [])];
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {images.map(({ id, label }) => (
        <figure key={id} className="shrink-0">
          <a href={driveImageUrl(id, 2000)} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={driveImageUrl(id, 700)} alt={`${piece.alt || piece.id} · ${label}`} loading="lazy" referrerPolicy="no-referrer" className="h-64 w-auto rounded-2xl bg-celeste" />
          </a>
          <figcaption className="mt-1 flex items-center justify-center gap-2 text-xs text-neutral-500">
            {label}
            <a href={driveDownloadUrl(id)} className="inline-flex items-center gap-1 underline underline-offset-4">
              <Download className="h-3 w-3" aria-hidden />
              Descargar
            </a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Publication({ piece, onAction }: { piece: CmPiece; onAction: (body: object) => void }) {
  const { instagram, tiktok, destacada } = piece.publicacion;
  const rows: ReactNode[] = [];

  if (piece.red.includes("instagram")) {
    let text: ReactNode = piece.estado === "aprobada" ? `Se publica sola: ${dateLabel(piece.fecha)}` : "Se publica sola cuando la aprueben";
    if (instagram?.estado === "publicada") {
      text = (
        <>
          Publicada
          {instagram.link && (
            <>
              {" · "}
              <a href={instagram.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">ver en Instagram</a>
            </>
          )}
          {instagram.historia?.error && ` · la story no se pudo compartir: ${instagram.historia.error}`}
        </>
      );
    } else if (instagram?.estado === "publicando") text = "Publicando…";
    else if (instagram?.estado === "error")
      text = (
        <span className="text-red-700">
          No se pudo publicar: {instagram.error}{" "}
          {!instagram.proximo_intento && piece.estado === "aprobada" && (
            <button type="button" onClick={() => onAction({ action: "reintentar" })} className={adminUi.editBtn}>Reintentar</button>
          )}
        </span>
      );
    rows.push(<p key="ig"><strong className="font-medium">Instagram</strong> · {text}</p>);
  }

  if (piece.destacada && instagram?.estado === "publicada") {
    rows.push(
      <p key="dest" className="flex flex-wrap items-center gap-2">
        <span><strong className="font-medium">Destacada</strong> · {destacada?.agregada ? `Agregada a «${piece.destacada}»` : `Agregala a «${piece.destacada}» desde la app`}</span>
        {!destacada?.agregada && (
          <button type="button" onClick={() => onAction({ action: "destacada_agregada" })} className={adminUi.editBtn}>Ya la agregué</button>
        )}
      </p>,
    );
  }

  if (piece.red.includes("tiktok")) {
    rows.push(
      <p key="tt" className="flex flex-wrap items-center gap-2">
        <span><strong className="font-medium">TikTok</strong> · {tiktok?.estado === "subida" ? "Subida a mano" : tiktok?.estado === "subir" ? "Hay que subirla" : "Se sube a mano"}</span>
        {tiktok?.estado === "subir" && (
          <button type="button" onClick={() => onAction({ action: "tiktok_subida" })} className={adminUi.editBtn}>Ya la subí</button>
        )}
        {piece.media.tiktok && <a href={driveDownloadUrl(piece.media.tiktok)} className="underline underline-offset-4">Descargar video</a>}
      </p>,
    );
  }

  if (!rows.length) return null;
  return <div className="space-y-1.5 rounded-2xl bg-celeste/50 px-4 py-3 text-sm">{rows}</div>;
}

type Form = "cambios" | "fecha" | "textos" | null;

function PieceCard({ piece, onSave }: { piece: CmPiece; onSave: (id: string, body: object) => Promise<string | null> }) {
  const [form, setForm] = useState<Form>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmLate, setConfirmLate] = useState(false);
  const locked = isLockedByInstagram(piece);

  async function send(body: object) {
    setSaving(true);
    setError(null);
    const failure = await onSave(piece.id, body);
    setSaving(false);
    if (failure) setError(failure);
    else setForm(null);
  }

  function approve() {
    if (piece.red.includes("instagram") && piece.fecha && toDate(piece.fecha) < new Date()) return setConfirmLate(true);
    void send({ action: "estado", estado: "aprobada" });
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    if (form === "cambios") return void send({ action: "estado", estado: "cambios", comentario: value("comentario") });
    if (form === "fecha") return void send({ action: "fecha", fecha: `${value("dia")} ${value("hora")}` });
    void send({ action: "textos", copy: value("copy"), hashtags: value("hashtags").split(/\s+/).filter(Boolean) });
  }

  const [day, time] = piece.fecha.split(" ");

  return (
    <article className={`${adminUi.card} space-y-4`} aria-label={piece.idea || piece.id}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-medium first-letter:uppercase">{dateLabel(piece.fecha)}</h3>
        <AdminBadge tone={STATUS_TONE[cmStatus(piece)]}>{CM_STATUS_LABELS[cmStatus(piece)]}</AdminBadge>
        <AdminBadge>{TYPES[piece.tipo] ?? "Pieza"}</AdminBadge>
        <AdminBadge>{PILLARS[piece.pilar] ?? piece.tema}</AdminBadge>
        {piece.destacada && <AdminBadge>Destacada: {piece.destacada}</AdminBadge>}
        {piece.waiting && <span className="ml-auto text-xs font-medium text-violeta">Esperando que la Mac lo tome</span>}
      </div>

      <Media piece={piece} />

      {piece.idea && <p className="text-sm text-neutral-600">{piece.idea}</p>}
      {piece.comentario && (
        <p className="whitespace-pre-wrap rounded-2xl bg-amarillo/40 px-4 py-3 text-sm"><strong className="font-medium">Cambios pedidos:</strong> {piece.comentario}</p>
      )}
      {piece.avisos.map((aviso) => <p key={aviso} className={adminUi.alertWarning}>{aviso}</p>)}
      <p className="whitespace-pre-wrap break-words rounded-2xl border border-petroleo/10 px-4 py-3 text-sm leading-relaxed">
        {piece.caption || <span className="text-neutral-500">Sin texto de publicación</span>}
      </p>
      <Publication piece={piece} onAction={send} />

      <div className="flex flex-wrap gap-2">
        {!locked && (
          <>
            {piece.estado !== "aprobada" ? (
              <button type="button" disabled={saving} onClick={approve} className={adminUi.primaryBtn}>Aprobar</button>
            ) : (
              <button type="button" disabled={saving} onClick={() => send({ action: "estado", estado: "pendiente" })} className={adminUi.secondaryBtn}>Volver a pendiente</button>
            )}
            <button type="button" onClick={() => setForm("cambios")} className={adminUi.secondaryBtn}>Pedir cambios</button>
            <button type="button" onClick={() => setForm("textos")} className={adminUi.secondaryBtn}>Editar texto</button>
            <button type="button" onClick={() => setForm("fecha")} className={adminUi.secondaryBtn}>Cambiar fecha</button>
            {piece.estado !== "rechazada" && (
              <button type="button" disabled={saving} onClick={() => send({ action: "estado", estado: "rechazada" })} className={adminUi.secondaryBtn}>Rechazar</button>
            )}
          </>
        )}
        {piece.caption && (
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(piece.caption);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                setError("No se pudo copiar: seleccionalo a mano");
              }
            }}
            className={adminUi.secondaryBtn}
          >
            <Copy className="h-4 w-4" aria-hidden />
            {copied ? "Copiado" : "Copiar texto"}
          </button>
        )}
        {piece.media.reel && <a href={driveDownloadUrl(piece.media.reel)} className={adminUi.secondaryBtn}><Download className="h-4 w-4" aria-hidden />Descargar reel</a>}
      </div>

      {form && (
        <form key={form} onSubmit={submit} className="space-y-3 rounded-2xl bg-celeste/40 p-4">
          {form === "cambios" && (
            <label className={adminUi.label}>
              Qué hay que cambiar
              <textarea name="comentario" required autoFocus rows={3} maxLength={2000} defaultValue={piece.comentario} className={`${adminUi.inputPlain} mt-1 w-full`} />
            </label>
          )}
          {form === "fecha" && (
            <div className="flex flex-wrap gap-3">
              <label className={adminUi.label}>Día<input type="date" name="dia" required defaultValue={day} className={`${adminUi.inputPlain} mt-1 block`} /></label>
              <label className={adminUi.label}>Hora (Argentina)<input type="time" name="hora" required defaultValue={time ?? "12:00"} className={`${adminUi.inputPlain} mt-1 block`} /></label>
            </div>
          )}
          {form === "textos" && (
            <>
              {piece.tipo !== "story" && (
                <label className={adminUi.label}>
                  Texto de la publicación
                  <textarea name="copy" rows={6} defaultValue={piece.copy} className={`${adminUi.inputPlain} mt-1 w-full`} />
                </label>
              )}
              <label className={adminUi.label}>
                Hashtags (separados por espacios, sin #)
                <input name="hashtags" defaultValue={piece.hashtags.join(" ")} className={`${adminUi.inputPlain} mt-1 w-full`} />
              </label>
              <p className="text-xs text-neutral-600">
                Para cambiar el texto de adentro de la imagen, usá «Pedir cambios».
                {piece.estado === "aprobada" && " Al guardar, la pieza vuelve a pendiente."}
              </p>
            </>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={adminUi.primaryBtn}>{saving ? "Guardando…" : "Guardar"}</button>
            <button type="button" onClick={() => setForm(null)} className={adminUi.secondaryBtn}>Cancelar</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}

      <AdminConfirmDialog
        open={confirmLate}
        title="La fecha ya pasó"
        description="Si la aprobás, se publica en Instagram apenas la Mac lo tome."
        confirmLabel="Aprobar y publicar"
        onCancel={() => setConfirmLate(false)}
        onConfirm={() => {
          setConfirmLate(false);
          void send({ action: "estado", estado: "aprobada" });
        }}
      />
    </article>
  );
}

/** Markdown mínimo de los guiones: títulos, negritas, tablas, separadores y párrafos. */
function Scripts({ markdown }: { markdown: string }) {
  const inline = (text: string) =>
    text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold">{part}</strong> : part));
  const cells = (row: string) => row.slice(1, -1).split("|").map((c) => c.trim());
  const lines = markdown.split("\n");
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("# ")) out.push(<h2 key={i} className="text-xl font-medium">{inline(line.slice(2))}</h2>);
    else if (line.startsWith("## ")) out.push(<h3 key={i} className="pt-2 text-base font-medium">{inline(line.slice(3))}</h3>);
    else if (line.trim() === "---") out.push(<hr key={i} className="border-petroleo/10" />);
    else if (line.startsWith("|")) {
      const start = i;
      while (lines[i + 1]?.startsWith("|")) i++;
      const rows = lines.slice(start, i + 1);
      out.push(
        <div key={start} className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className={adminUi.tableHead}><tr>{cells(rows[0]).map((c, n) => <th key={n} className="px-3 py-2">{inline(c)}</th>)}</tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.slice(2).map((row, r) => <tr key={r}>{cells(row).map((c, n) => <td key={n} className="px-3 py-2 align-top">{inline(c)}</td>)}</tr>)}
            </tbody>
          </table>
        </div>,
      );
    } else if (line.trim()) out.push(<p key={i}>{inline(line)}</p>);
  }
  return <article className={`${adminUi.card} space-y-3 text-sm leading-relaxed`}>{out}</article>;
}

function Connection({ connected, onChange }: { connected: boolean; onChange: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"nueva" | "borrar" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(method: "POST" | "DELETE") {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/cm/token", { method }).catch(() => null);
    setBusy(false);
    setConfirm(null);
    if (!res?.ok) return setError("No se pudo completar");
    setToken(method === "POST" ? (await res.json()).token : null);
    onChange();
  }

  return (
    <div className={`${adminUi.card} space-y-4 text-sm leading-relaxed`}>
      <h2 className="text-base font-medium">Conectar SOSme Studio</h2>
      <p>La Mac genera las piezas y publica. Con esta clave sincroniza con el panel una vez por minuto, mientras SOSme Studio esté abierto.</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Generá la clave.</li>
        <li>Copiá las dos líneas que aparecen en el archivo <code>studio/.env</code> de la carpeta de CM.</li>
        <li>Cerrá y volvé a abrir SOSme Studio.</li>
      </ol>
      {token && (
        <div className="space-y-2">
          <p className={adminUi.alertWarning}>Copiala ahora: no se vuelve a mostrar. No la compartas.</p>
          <textarea readOnly rows={3} aria-label="Líneas para studio/.env" value={`SOSME_ADMIN_URL=${window.location.origin}\nSOSME_ADMIN_TOKEN=${token}`} onFocus={(e) => e.currentTarget.select()} className={`${adminUi.inputPlain} w-full font-mono text-xs`} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => (connected ? setConfirm("nueva") : run("POST"))} className={adminUi.primaryBtn}>
          {connected ? "Generar una clave nueva" : "Generar clave"}
        </button>
        {connected && <button type="button" disabled={busy} onClick={() => setConfirm("borrar")} className={adminUi.secondaryBtn}>Desconectar</button>}
      </div>
      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}
      <AdminConfirmDialog
        open={confirm !== null}
        title={confirm === "borrar" ? "¿Desconectar la Mac?" : "¿Generar una clave nueva?"}
        description="La clave actual deja de funcionar. Hasta cargar una nueva en la Mac, SOSme Studio no sincroniza ni publica."
        confirmLabel={confirm === "borrar" ? "Desconectar" : "Generar"}
        destructive={confirm === "borrar"}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => run(confirm === "borrar" ? "DELETE" : "POST")}
      />
    </div>
  );
}

function Highlights({ pieces }: { pieces: CmPiece[] }) {
  const groups = [...new Set(pieces.map((p) => p.destacada as string))].sort();
  if (!groups.length) return <AdminEmptyState>Todavía no hay stories para destacadas.</AdminEmptyState>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {groups.map((group) => (
        <section key={group} className={adminUi.card}>
          <h2 className="text-base font-medium">{group}</h2>
          <ul className="mt-3 space-y-3">
            {pieces.filter((p) => p.destacada === group).map((p) => (
              <li key={p.id} className="flex items-center gap-3 text-sm">
                {p.media.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={driveImageUrl(p.media.images[0], 120)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-16 w-9 shrink-0 rounded-md object-cover" />
                )}
                <span>
                  <span className="block font-medium">{p.alt || p.idea || p.id}</span>
                  <span className="text-neutral-500">
                    {dateLabel(p.fecha)} · {p.publicacion.destacada?.agregada ? "Agregada" : p.publicacion.instagram?.estado === "publicada" ? "Publicada: agregala" : CM_STATUS_LABELS[cmStatus(p)]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function AdminCmPanel() {
  const [data, setData] = useState<Overview | null>(null);
  const [period, setPeriod] = useState<CmPeriod>({ kind: "proximas" });
  const [scriptMonth, setScriptMonth] = useState<string | null>(null);
  const [view, setView] = useState<View>("piezas");
  const [filter, setFilter] = useState<Filter>("todas");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/cm").catch(() => null);
    if (!res?.ok) return setError("No se pudieron cargar las piezas");
    setError(null);
    setData(await res.json());
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const interval = setInterval(load, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [load]);

  async function save(id: string, body: object): Promise<string | null> {
    const res = await fetch(`/api/admin/cm/pieces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!res) return "Error de conexión";
    if (!res.ok) return (await res.json().catch(() => ({}))).error ?? "No se pudo guardar";
    await load();
    return null;
  }

  if (!data) return error ? <p role="alert" className={adminUi.alertError}>{error}</p> : <AdminLoading />;

  const lastSync = data.lastSyncAt ? new Date(data.lastSyncAt) : null;
  const { stale } = data;
  const months = [...new Set(data.pieces.map((p) => p.month))].sort().reverse();
  const scriptMonths = Object.keys(data.guiones).filter((m) => data.guiones[m]).sort().reverse();
  const currentScripts = scriptMonth ?? scriptMonths.find((m) => m === data.today.slice(0, 7)) ?? scriptMonths[0] ?? null;
  const inPeriod = data.pieces.filter((p) => isInPeriod(p.fecha, period, data.today));
  const count = (status: CmStatus) => inPeriod.filter((p) => cmStatus(p) === status).length;
  const list = inPeriod.filter((p) => filter === "todas" || cmStatus(p) === filter);
  // Lo que quedó atrás sin salir no se ve en «De hoy en adelante»: se avisa para que no se pierda.
  const overdue = period.kind === "proximas"
    ? data.pieces.filter((p) => p.fecha && p.fecha.slice(0, 10) < data.today && ["pendiente", "aprobada", "cambios"].includes(cmStatus(p))).length
    : 0;
  const periodValue = period.kind === "mes" ? period.month : period.kind;

  function changePeriod(value: string) {
    if (value === "rango") return setPeriod({ kind: "rango", from: data?.today ?? "", to: "" });
    if (/^\d{4}-\d{2}$/.test(value)) return setPeriod({ kind: "mes", month: value });
    setPeriod({ kind: value as "proximas" | "hoy" | "semana" | "todas" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <AdminSubTabs
          tabs={[{ id: "piezas", label: "Piezas" }, { id: "guiones", label: "Guiones" }, { id: "destacadas", label: "Destacadas" }, { id: "conexion", label: "Conexión" }]}
          active={view}
          onChange={(id) => setView(id as View)}
        />
        {view === "guiones" && currentScripts && (
          <select aria-label="Mes" value={currentScripts} onChange={(e) => setScriptMonth(e.target.value)} className={adminUi.inputPlain}>
            {scriptMonths.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        )}
      </div>

      {!data.connected && view !== "conexion" && (
        <p className={adminUi.alertWarning}>La Mac todavía no está conectada. Andá a <button type="button" onClick={() => setView("conexion")} className="font-medium underline">Conexión</button>.</p>
      )}
      {data.connected && (
        <p className={stale ? adminUi.alertWarning : "text-xs text-neutral-500"}>
          {lastSync ? `Última sincronización con la Mac: ${lastSync.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}.` : "La Mac todavía no sincronizó."}
          {stale && " Lo aprobado se publica igual, aunque la Mac esté cerrada. Abrí SOSme Studio para subir piezas nuevas o cambios de imagen."}
          {data.waiting > 0 && ` Decisiones de la web que la Mac todavía no copió a sus archivos: ${data.waiting} (no frenan la publicación).`}
        </p>
      )}
      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}

      {view === "conexion" && <Connection connected={data.connected} onChange={load} />}
      {view === "guiones" && (currentScripts ? <Scripts markdown={data.guiones[currentScripts]} /> : <AdminEmptyState>Todavía no hay guiones para grabar.</AdminEmptyState>)}
      {view === "destacadas" && <Highlights pieces={data.pieces.filter((p) => p.destacada)} />}
      {view === "piezas" && (
        <>
          <div className={`${adminUi.toolbar} !justify-start`}>
            <label className={`flex items-center gap-2 ${adminUi.label}`}>
              Fecha
              <select value={periodValue} onChange={(e) => changePeriod(e.target.value)} className={adminUi.inputPlain}>
                <option value="proximas">De hoy en adelante</option>
                <option value="hoy">Hoy</option>
                <option value="semana">Esta semana</option>
                {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                <option value="rango">Entre dos fechas</option>
                <option value="todas">Todas las fechas</option>
              </select>
            </label>
            {period.kind === "rango" && (
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" aria-label="Desde" value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} className={adminUi.inputPlain} />
                <span className="text-sm text-neutral-500">hasta</span>
                <input type="date" aria-label="Hasta" value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} className={adminUi.inputPlain} />
              </div>
            )}
            <label className={`flex items-center gap-2 ${adminUi.label}`}>
              Estado
              <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className={adminUi.inputPlain}>
                <option value="todas">Todos ({inPeriod.length})</option>
                {CM_STATUSES.map((s) => <option key={s} value={s}>{CM_STATUS_LABELS[s]} ({count(s)})</option>)}
              </select>
            </label>
          </div>
          {overdue > 0 && (
            <p className={adminUi.alertWarning}>
              Hay {overdue} {overdue === 1 ? "pieza" : "piezas"} con fecha anterior a hoy sin publicar.{" "}
              <button type="button" onClick={() => setPeriod({ kind: "todas" })} className="font-medium underline">Ver todas las fechas</button>
            </p>
          )}
          {!list.length && <AdminEmptyState>{data.pieces.length ? "No hay piezas con estos filtros." : "Todavía no llegaron piezas desde la Mac."}</AdminEmptyState>}
          {list.map((piece, i) => (
            <div key={piece.id} className="space-y-3">
              {(i === 0 || weekLabel(list[i - 1].fecha) !== weekLabel(piece.fecha)) && <h2 className={`pt-2 ${adminUi.sectionTitle}`}>{weekLabel(piece.fecha)}</h2>}
              <PieceCard piece={piece} onSave={save} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
