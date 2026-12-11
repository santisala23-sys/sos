"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Mic, Upload, Video as VideoIcon, X } from "lucide-react";
import { errorText, uploadTake, type Video } from "@/components/admin/sellers/api";
import { canRecordInBrowser, Recorder } from "@/components/vendedor/Recorder";
import { isVoiceStep, readingOf } from "@/lib/sellers/scripts";

const BIG = "flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 px-6 text-xl font-medium";
const PRIMARY = `${BIG} border-violeta bg-violeta text-crema`;
const SECONDARY = `${BIG} border-petroleo bg-white text-petroleo`;

/** Grabar corte por corte: muestra qué hacer, graba con la letra en pantalla y pasa al que falta. */
export function GuidedRecording({ video, onClose }: { video: Video; onClose: () => void }) {
  const { item, request } = video;
  const { steps } = request;
  // Se fija al abrir: la lista de afuera se actualiza recién al cerrar.
  const [done, setDone] = useState(
    () => new Set(item.uploads.filter((u) => !u.redo_note).map((u) => u.step_id)),
  );
  const [index, setIndex] = useState(() => Math.max(0, steps.findIndex((s) => !done.has(s.id))));
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const step = steps[index]!;
  const voice = isVoiceStep(step.title);
  const reading = readingOf(step);
  const script = reading.text;
  const redoNote = item.uploads.find((u) => u.step_id === step.id)?.redo_note;
  const ready = done.has(step.id);

  /** El próximo que falta, buscando desde el actual y volviendo al principio. */
  function next(have: Set<string>) {
    const order = [...steps.keys()].map((i) => (index + 1 + i) % steps.length);
    const pending = order.find((i) => !have.has(steps[i]!.id));
    if (pending === undefined) setFinished(true);
    else setIndex(pending);
  }

  async function send(file: File | undefined) {
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      await uploadTake(item.id, step.id, file, voice ? "audio/mp4" : "video/mp4", setProgress);
      const have = new Set(done).add(step.id);
      setDone(have);
      next(have);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[95] overflow-y-auto bg-crema text-petroleo" role="dialog" aria-modal="true" aria-label="Grabar paso a paso">
      <div className="mx-auto flex min-h-full max-w-md flex-col gap-5 p-5 pb-10">
        <div className="flex items-start justify-between gap-3">
          <p className="text-base font-medium">{request.title} · {item.seller_name}</p>
          <button type="button" onClick={onClose} aria-label="Salir de la grabación" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-petroleo bg-white">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>

        {finished ? (
          <>
            <p className="flex items-center gap-3 rounded-3xl bg-menta p-6 text-2xl font-medium leading-snug">
              <CheckCircle2 className="h-9 w-9 shrink-0" aria-hidden />
              ¡Listo! Ya están todos los cortes. Quedó en «Para revisar».
            </p>
            <button type="button" onClick={onClose} className={PRIMARY}>Cerrar</button>
          </>
        ) : (
          <>
            <div>
              <p className="text-lg font-medium">Corte {index + 1} de {steps.length} · {voice ? "solo tu voz" : "con cámara"}</p>
              <div className="mt-2 flex gap-1.5" aria-hidden>
                {steps.map((s, i) => (
                  <span key={s.id} className={`h-2.5 flex-1 rounded-full ${done.has(s.id) ? "bg-violeta" : i === index ? "bg-petroleo" : "bg-petroleo/20"}`} />
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6">
              <p className="text-base font-medium text-violeta">Tenés que decir</p>
              <p className={`mt-2 font-medium leading-snug ${script.length > 140 ? "text-2xl" : "text-3xl"}`}>{script}</p>
              {reading.short !== script && <p className="mt-3 text-lg font-light leading-snug">{reading.short}</p>}
              {reading.hint && <p className="mt-3 text-lg font-light leading-snug">{reading.hint}</p>}
            </div>

            {redoNote && !ready && <p className="rounded-2xl bg-amarillo p-4 text-lg font-medium">Hacelo de nuevo: {redoNote}</p>}
            {ready && (
              <p className="flex items-center gap-2 text-lg font-medium">
                <CheckCircle2 className="h-6 w-6" aria-hidden />
                Este ya está grabado.
              </p>
            )}
            {error && <p className="rounded-2xl bg-amarillo p-4 text-lg font-medium" role="alert">{error}</p>}

            {progress !== null ? (
              <p className="rounded-3xl bg-celeste p-5 text-2xl font-medium" role="status">Subiendo… {progress}% · no cierres</p>
            ) : (
              <>
                <button type="button" className={PRIMARY} onClick={() => (canRecordInBrowser() ? setRecording(true) : fileRef.current?.click())}>
                  {voice ? <Mic className="h-7 w-7" aria-hidden /> : <VideoIcon className="h-7 w-7" aria-hidden />}
                  {ready ? "Grabar de nuevo" : "Grabar"}
                </button>
                <button type="button" className={SECONDARY} onClick={() => fileRef.current?.click()}>
                  <Upload className="h-6 w-6" aria-hidden />
                  Subir un archivo
                </button>
                <div className="flex justify-between text-lg font-medium">
                  <button type="button" disabled={index === 0} onClick={() => { setError(null); setIndex(index - 1); }} className="inline-flex min-h-12 items-center gap-2 disabled:opacity-30">
                    <ArrowLeft className="h-5 w-5" aria-hidden />
                    Anterior
                  </button>
                  <button type="button" disabled={index === steps.length - 1} onClick={() => { setError(null); setIndex(index + 1); }} className="inline-flex min-h-12 items-center gap-2 disabled:opacity-30">
                    Siguiente
                    <ArrowRight className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {recording && (
        <Recorder text={script} audioOnly={voice} onClose={() => setRecording(false)} onUse={(file) => { setRecording(false); void send(file); }} />
      )}
      <input ref={fileRef} type="file" accept={voice ? "audio/*,video/*" : "video/*"} hidden onChange={(e) => { void send(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
