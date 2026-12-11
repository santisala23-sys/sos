"use client";

import { useRef, useState } from "react";
import { Check, ExternalLink, Mic, Play, RotateCcw, Trash2, Upload, Video as VideoIcon, X } from "lucide-react";
import { adminUi } from "@/components/admin/adminUi";
import { call, errorText, uploadTake, type Video } from "@/components/admin/sellers/api";
import { GuidedRecording } from "@/components/admin/sellers/GuidedRecording";
import { canRecordInBrowser, Recorder } from "@/components/vendedor/Recorder";
import { driveImageUrl, drivePreviewUrl } from "@/lib/cm/types";
import { isVoiceStep, readingOf } from "@/lib/sellers/scripts";
import { cn } from "@/lib/utils/cn";

const DEFAULT_CAPTION = "Mirá lo que hacemos en SOSme 💜 sosme.com.ar";

type Step = Video["request"]["steps"][number];

/** Lo que se lee al grabar: lo que está entre «comillas», si lo hay. */
const scriptOf = (step: Step) => readingOf(step).text;
const labelOf = (step: Step) => readingOf(step).short;

function Take({ video, step, reload, onError }: {
  video: Video;
  step: Step;
  reload: () => Promise<void>;
  onError: (message: string | null) => void;
}) {
  const { item, request } = video;
  const upload = item.uploads.find((u) => u.step_id === step.id);
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const open = item.status !== "published";
  // Desde el admin se puede grabar por cualquiera; los vendedores también tienen su link.
  const canRecord = open;
  const isVideo = request.kind === "video";
  const voice = isVoiceStep(step.title);

  async function send(file: File | undefined) {
    if (!file) return;
    onError(null);
    setProgress(0);
    try {
      await uploadTake(item.id, step.id, file, voice ? "audio/mp4" : isVideo ? "video/mp4" : "image/jpeg", setProgress);
      setPlaying(false);
      await reload();
    } catch (error) {
      onError(errorText(error));
    } finally {
      setProgress(null);
    }
  }

  async function redo() {
    onError(null);
    try {
      await call(`/api/admin/seller-requests/${item.id}`, "PATCH", { status: "redo", stepId: step.id, note });
      setAsking(false);
      setNote("");
      await reload();
    } catch (error) {
      onError(errorText(error));
    }
  }

  return (
    <li className="space-y-2 rounded-2xl border border-petroleo/10 p-3">
      <div className="flex gap-3">
        {upload ? (
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            aria-label={playing ? `Cerrar corte ${step.position}` : `Ver corte ${step.position}`}
            className="relative h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-petroleo"
          >
            {voice ? (
              <Mic className="absolute left-1/2 top-3 h-5 w-5 -translate-x-1/2 text-white/80" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={driveImageUrl(upload.drive_file_id, 300)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
            )}
            <span className="absolute inset-0 flex items-center justify-center text-white">
              {playing ? <X className="h-6 w-6 drop-shadow" /> : <Play className="h-6 w-6 drop-shadow" />}
            </span>
          </button>
        ) : (
          <span className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-petroleo/25 text-xs text-neutral-500">
            Falta
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm text-petroleo">
            <strong>{step.position}.</strong> {labelOf(step)}
          </p>
          {upload?.redo_note && (
            <p className="rounded-xl bg-amarillo px-3 py-1 text-xs font-medium text-petroleo">Repetir: {upload.redo_note}</p>
          )}
          {progress !== null ? (
            <p className="text-sm font-medium text-violeta" role="status">Subiendo… {progress}%</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {canRecord && isVideo && (
                <button type="button" className={adminUi.editBtn} onClick={() => (canRecordInBrowser() ? setRecording(true) : fileRef.current?.click())}>
                  {voice ? <Mic className="h-3.5 w-3.5" /> : <VideoIcon className="h-3.5 w-3.5" />}
                  {upload ? "Grabar de nuevo" : "Grabar"}
                </button>
              )}
              {canRecord && (
                <button type="button" className={adminUi.editBtn} onClick={() => fileRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" />
                  Subir archivo
                </button>
              )}
              {upload && open && (
                <button type="button" className={adminUi.editBtn} onClick={() => setAsking((v) => !v)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Pedir repetir
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {playing && upload && (
        <iframe
          src={drivePreviewUrl(upload.drive_file_id)}
          title={`Corte ${step.position}`}
          allow="autoplay; fullscreen"
          allowFullScreen
          className={cn("mx-auto w-full max-w-xs rounded-xl bg-black", voice ? "h-40" : "aspect-[9/16]")}
        />
      )}

      {asking && (
        <div className="flex flex-wrap gap-2">
          <input
            className={cn(adminUi.inputPlain, "min-w-[12rem] flex-1")}
            placeholder="Qué cambiar, con palabras simples (ej: Con más luz)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
          />
          <button type="button" className={adminUi.primaryBtn} onClick={() => void redo()}>Mandar</button>
        </div>
      )}

      {recording && (
        <Recorder
          text={scriptOf(step)}
          audioOnly={voice}
          onClose={() => setRecording(false)}
          onUse={(file) => { setRecording(false); void send(file); }}
        />
      )}
      <input ref={fileRef} type="file" accept={voice ? "audio/*,video/*" : isVideo ? "video/*" : "image/*"} hidden onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} />
    </li>
  );
}

export function VideoCard({ video, reload }: { video: Video; reload: () => Promise<void> }) {
  const { item, request } = video;
  const [loadingFinal, setLoadingFinal] = useState(false);
  const [finalLink, setFinalLink] = useState("");
  const [caption, setCaption] = useState(item.final_caption || DEFAULT_CAPTION);
  const [error, setError] = useState<string | null>(null);
  const [guided, setGuided] = useState(false);

  const total = request.steps.length;
  const done = item.uploads.length;
  const only = total === 1 && done === 1 ? item.uploads[0]! : null;
  const waiting = item.status === "uploaded" || item.status === "review";

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      setLoadingFinal(false);
      await reload();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const patch = (status: string, extra: object = {}) =>
    run(() => call(`/api/admin/seller-requests/${item.id}`, "PATCH", { status, ...extra }));

  function remove() {
    if (!window.confirm(`¿Borrar «${request.title}» de ${item.seller_name}? Los archivos quedan en Drive.`)) return;
    void run(() => call(`/api/admin/seller-requests/${item.id}`, "DELETE"));
  }

  return (
    <article className={cn(adminUi.card, "space-y-3")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-medium text-petroleo">{request.title}</p>
          <p className="text-sm text-neutral-600">
            {item.seller_name} · {item.seller_team ? "equipo" : "vendedor"} · {done} de {total} {total === 1 ? "corte" : "cortes"}
            {request.suggested_date && ` · para el ${request.suggested_date.split("-").reverse().join("/")}`}
          </p>
        </div>
        <button type="button" onClick={remove} aria-label={`Borrar ${request.title} de ${item.seller_name}`} className="rounded-full p-2 text-neutral-400 hover:bg-red-50 hover:text-red-700">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {(item.status === "todo" || item.status === "redo") && (
        <button type="button" className={cn(adminUi.primaryBtn, "w-full justify-center sm:w-auto")} onClick={() => setGuided(true)}>
          <VideoIcon className="h-4 w-4" />
          {done === 0 ? "Comenzar grabación" : "Seguir grabando"}
        </button>
      )}
      {guided && (
        <GuidedRecording video={video} onClose={() => { setGuided(false); void reload(); }} />
      )}

      {item.status === "redo" && item.note && <p className="text-sm text-neutral-600">Le pediste: {item.note}</p>}

      <ul className="space-y-2">
        {request.steps.map((step) => (
          <Take key={step.id} video={video} step={step} reload={reload} onError={setError} />
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        {waiting && (
          <button type="button" className={adminUi.primaryBtn} onClick={() => void patch("editing")}>
            <Check className="h-4 w-4" />
            Aprobar y mandar a editar
          </button>
        )}
        {(waiting || item.status === "editing") && only && (
          <button type="button" className={adminUi.secondaryBtn} onClick={() => void patch("ready", { finalLink: only.drive_file_id, caption })}>
            Usar así, sin editar
          </button>
        )}
        {(item.status === "todo" || item.status === "redo") && done > 0 && done < total && (
          <button type="button" className={adminUi.secondaryBtn} onClick={() => void patch("uploaded")}>
            Revisar con lo que hay
          </button>
        )}
        {(item.status === "editing" || item.status === "ready") && (
          <button type="button" className={adminUi.secondaryBtn} onClick={() => setLoadingFinal((v) => !v)}>
            {item.status === "ready" ? "Cambiar el video final" : "Cargar el video editado"}
          </button>
        )}
        {item.final_drive_id && (item.status === "ready" || item.status === "published") && (
          <a className={adminUi.secondaryBtn} href={`https://drive.google.com/file/d/${item.final_drive_id}/view`} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            Ver el video final
          </a>
        )}
        {item.status === "ready" && (
          <button type="button" className={adminUi.primaryBtn} onClick={() => void patch("published")}>
            Ya lo publiqué
          </button>
        )}
      </div>

      {item.status === "editing" && (
        <p className="text-sm text-neutral-600">Aprobado. En la Mac, pedile a Claude: «editá los videos aprobados».</p>
      )}

      {loadingFinal && (
        <div className="space-y-2">
          <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Link de Drive del video editado (compartido con el link)" value={finalLink} onChange={(e) => setFinalLink(e.target.value)} />
          <textarea className={cn(adminUi.inputPlain, "w-full")} rows={3} placeholder="Texto de la publicación" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={2000} />
          <button type="button" className={adminUi.primaryBtn} onClick={() => void patch("ready", { finalLink, caption })}>
            Dejarlo listo
          </button>
        </div>
      )}
      {error && <p className={adminUi.alertError}>{error}</p>}
    </article>
  );
}
