"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Download, Film, Image as ImageIcon, Send, Share2, Volume2 } from "lucide-react";
import type { SellerRequest } from "@/lib/db/queries-sellers";
import { drivePreviewUrl } from "@/lib/cm/types";
import { cn } from "@/lib/utils/cn";
import { canRecordInBrowser, Recorder } from "@/components/vendedor/Recorder";

const BIG = "flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 px-6 text-xl font-medium disabled:opacity-60";
const PRIMARY = `${BIG} border-violeta bg-violeta text-crema`;
const SECONDARY = `${BIG} border-petroleo bg-white text-petroleo`;

type Phase = "pick" | "uploading" | "done" | "error";

/** Sube el archivo directo a Drive con una sesión que abre nuestro servidor. */
function uploadToDrive(uploadUrl: string, file: File, mime: string, onProgress: (pct: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", mime);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const id = JSON.parse(xhr.responseText)?.id;
        if (xhr.status >= 200 && xhr.status < 300 && typeof id === "string") resolve(id);
        else reject(new Error("upload"));
      } catch {
        reject(new Error("upload"));
      }
    };
    xhr.onerror = () => reject(new Error("upload"));
    xhr.send(file);
  });
}

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-AR";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

export function RequestFlow({ request }: { request: SellerRequest }) {
  const router = useRouter();
  const { steps, kind, title, intro } = request.request;
  const isVideo = kind === "video";

  const [index, setIndex] = useState(-1); // -1 = portada del pedido
  const [uploaded, setUploaded] = useState<Set<string>>(
    () => new Set(request.uploads.map((upload) => upload.step_id)),
  );
  const [phase, setPhase] = useState<Phase>("pick");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const step = steps[index];
  const lastIndex = steps.length - 1;
  const accept = isVideo ? "video/*" : "image/*";

  async function api(path: string, body?: unknown) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; uploadUrl?: string };
    if (!res.ok) throw new Error(data.error ?? "Algo salió mal");
    return data;
  }

  async function handleFile(file: File | undefined) {
    if (!file || !step) return;
    setPhase("uploading");
    setProgress(0);
    setMessage(null);
    const mime = file.type || (isVideo ? "video/mp4" : "image/jpeg");
    try {
      const { uploadUrl } = await api("/api/vendedor/subida/iniciar", {
        sellerRequestId: request.id,
        stepId: step.id,
        mime,
        size: file.size,
      });
      const fileId = await uploadToDrive(uploadUrl!, file, mime, setProgress);
      await api("/api/vendedor/subida/terminar", {
        sellerRequestId: request.id,
        stepId: step.id,
        fileId,
      });
      setUploaded((current) => new Set(current).add(step.id));
      setPhase("done");
    } catch (error) {
      const text = error instanceof Error && error.message !== "upload" ? error.message : null;
      setMessage(text ?? "No se pudo subir. Probá de nuevo con buena señal.");
      setPhase("error");
    }
  }

  function goTo(next: number) {
    window.speechSynthesis?.cancel();
    setIndex(next);
    setPhase(next >= 0 && next < steps.length && uploaded.has(steps[next]!.id) ? "done" : "pick");
    setMessage(null);
    window.scrollTo({ top: 0 });
  }

  async function finish() {
    setSending(true);
    setMessage(null);
    try {
      await api(`/api/vendedor/pedidos/${request.id}/terminar`);
      router.push("/vendedor");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Algo salió mal");
      setSending(false);
    }
  }

  async function markPublished() {
    setSending(true);
    try {
      await api(`/api/vendedor/pedidos/${request.id}/publicado`);
      router.push("/vendedor");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Algo salió mal");
      setSending(false);
    }
  }

  const back = (
    <Link href="/vendedor" className="mb-4 inline-flex min-h-12 items-center gap-2 text-xl font-medium underline underline-offset-4">
      <ArrowLeft className="h-6 w-6" aria-hidden />
      Volver
    </Link>
  );

  async function share() {
    setMessage(null);
    const caption = request.final_caption;
    try {
      if (caption) await navigator.clipboard.writeText(caption).catch(() => undefined);
      const res = await fetch(pieceUrl);
      if (!res.ok) throw new Error("No pudimos traer la pieza. Probá de nuevo.");
      const blob = await res.blob();
      const file = new File([blob], `sosme.${isVideo ? "mp4" : "jpg"}`, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption || undefined });
        setMessage(caption ? "El texto ya está copiado: pegalo en tu publicación." : null);
      } else {
        setMessage("Tu celular no puede compartir desde acá. Tocá «Descargar» y subila a Instagram.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // cerró el menú
      setMessage(error instanceof Error ? error.message : "No se pudo compartir");
    }
  }

  const pieceUrl = `/api/vendedor/pedidos/${request.id}/pieza`;

  if (request.status === "ready" || request.status === "published") {
    const ready = request.status === "ready";
    return (
      <div className="space-y-5">
        {back}
        <h1 className="text-4xl font-medium leading-tight">{title}</h1>
        <p className="flex items-center gap-3 rounded-2xl bg-menta p-5 text-2xl font-medium leading-snug">
          <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden />
          {ready ? "¡Está lista para que la publiques!" : "Ya la publicaste. ¡Gracias!"}
        </p>
        {request.final_drive_id && (
          <>
            {isVideo ? (
              <video src={pieceUrl} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pieceUrl} alt={title} className="w-full rounded-2xl bg-celeste" />
            )}
            {ready && request.final_caption && (
              <div className="rounded-2xl bg-white p-4">
                <p className="text-lg font-medium">El texto para tu publicación</p>
                <p className="mt-1 whitespace-pre-line text-xl font-light leading-snug">{request.final_caption}</p>
              </div>
            )}
            {ready && (
              <>
                <button type="button" onClick={() => void share()} className={PRIMARY}>
                  <Share2 className="h-7 w-7" aria-hidden />
                  Compartir
                </button>
                <a href={pieceUrl} download={`sosme.${isVideo ? "mp4" : "jpg"}`} className={SECONDARY}>
                  <Download className="h-7 w-7" aria-hidden />
                  Descargar
                </a>
              </>
            )}
          </>
        )}
        {ready && (
          <button type="button" onClick={() => void markPublished()} disabled={sending} className={SECONDARY}>
            Ya la publiqué
          </button>
        )}
        {message && <p className="rounded-2xl bg-amarillo p-4 text-xl font-medium leading-snug" role="status">{message}</p>}
      </div>
    );
  }

  if (request.status === "uploaded" || request.status === "editing" || request.status === "review") {
    return (
      <div className="space-y-5">
        {back}
        <h1 className="text-4xl font-medium leading-tight">{title}</h1>
        <p className="rounded-2xl bg-celeste p-5 text-2xl font-medium leading-snug">
          Ya lo mandaste. SOSme lo está mirando.
        </p>
      </div>
    );
  }

  // Portada del pedido
  if (index === -1) {
    return (
      <div className="space-y-5">
        {back}
        <h1 className="text-4xl font-medium leading-tight">{title}</h1>
        {intro && <p className="text-2xl font-light leading-snug">{intro}</p>}
        {request.status === "redo" && request.note && (
          <p className="rounded-2xl bg-amarillo p-5 text-xl font-medium leading-snug">{request.note}</p>
        )}
        <p className="text-2xl font-light leading-snug">
          {steps.length === 1 ? "Es 1 corte." : `Son ${steps.length} cortes cortitos. Vamos de a uno.`}
        </p>
        <button type="button" onClick={() => goTo(0)} className={PRIMARY}>
          Empezar
          <ArrowRight className="h-6 w-6" aria-hidden />
        </button>
      </div>
    );
  }

  // Final: enviar
  if (index > lastIndex) {
    return (
      <div className="space-y-5">
        <h1 className="text-4xl font-medium leading-tight">¡Terminaste!</h1>
        <p className="text-2xl font-light leading-snug">
          {uploaded.size === steps.length
            ? "Subiste todos los cortes."
            : `Subiste ${uploaded.size} de ${steps.length} cortes.`}
        </p>
        {message && <p className="text-xl font-medium text-red-700" role="alert">{message}</p>}
        <button type="button" onClick={() => void finish()} disabled={sending || uploaded.size === 0} className={PRIMARY}>
          <Send className="h-6 w-6" aria-hidden />
          {sending ? "Enviando…" : "Mandar a SOSme"}
        </button>
        <button type="button" onClick={() => goTo(lastIndex)} className={SECONDARY}>
          <ArrowLeft className="h-6 w-6" aria-hidden />
          Volver atrás
        </button>
      </div>
    );
  }

  const stepText = [step!.title, step!.instruction].filter(Boolean).join(". ");
  // En pantalla va solo lo que hay que decir: lo que está entre «comillas», si lo hay.
  const script = step!.title.match(/«(.+)»/)?.[1] ?? step!.title;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => goTo(index - 1)}
        className="inline-flex min-h-12 items-center gap-2 text-xl font-medium underline underline-offset-4"
      >
        <ArrowLeft className="h-6 w-6" aria-hidden />
        Atrás
      </button>

      <div>
        <p className="text-xl font-medium">
          Corte {index + 1} de {steps.length}
        </p>
        <div className="mt-2 flex gap-2" aria-hidden>
          {steps.map((item, i) => (
            <span
              key={item.id}
              className={cn(
                "h-3 flex-1 rounded-full",
                uploaded.has(item.id) ? "bg-violeta" : i === index ? "bg-petroleo" : "bg-petroleo/20",
              )}
            />
          ))}
        </div>
      </div>

      <h1 className="text-4xl font-medium leading-tight">{step!.title}</h1>
      {step!.instruction && <p className="text-2xl font-light leading-snug">{step!.instruction}</p>}

      <button type="button" onClick={() => speak(stepText)} className={SECONDARY}>
        <Volume2 className="h-6 w-6" aria-hidden />
        Escuchar
      </button>

      {step!.example_drive_id && (
        <div>
          <p className="mb-2 text-xl font-medium">Mirá cómo se hace</p>
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <iframe
              src={drivePreviewUrl(step!.example_drive_id)}
              title="Ejemplo"
              allow="autoplay; fullscreen"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </div>
      )}

      {phase === "pick" && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => (isVideo && canRecordInBrowser() ? setRecording(true) : cameraRef.current?.click())}
            className={PRIMARY}
          >
            {isVideo ? <Film className="h-7 w-7" aria-hidden /> : <Camera className="h-7 w-7" aria-hidden />}
            {isVideo ? "Grabar video" : "Sacar foto"}
          </button>
          {isVideo && (
            <button type="button" onClick={() => cameraRef.current?.click()} className={SECONDARY}>
              <Camera className="h-7 w-7" aria-hidden />
              Grabar con la cámara del celular
            </button>
          )}
          <button type="button" onClick={() => galleryRef.current?.click()} className={SECONDARY}>
            <ImageIcon className="h-7 w-7" aria-hidden />
            Elegir de mi galería
          </button>
          <button type="button" onClick={() => goTo(index + 1)} className="min-h-12 w-full text-xl font-medium underline underline-offset-4">
            Saltar este
          </button>
        </div>
      )}

      {phase === "uploading" && (
        <div className="space-y-3 rounded-2xl bg-celeste p-5" role="status" aria-live="polite">
          <p className="text-2xl font-medium">Subiendo… {progress}%</p>
          <div className="h-5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-violeta transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xl font-light">No cierres esta pantalla.</p>
        </div>
      )}

      {phase === "done" && (
        <div className="space-y-3">
          <p className="flex items-center gap-3 rounded-2xl bg-menta p-5 text-2xl font-medium">
            <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden />
            ¡Muy bien! Ya está.
          </p>
          <button type="button" onClick={() => goTo(index + 1)} className={PRIMARY}>
            {index === lastIndex ? "Terminar" : "Siguiente"}
            <ArrowRight className="h-6 w-6" aria-hidden />
          </button>
          <button type="button" onClick={() => setPhase("pick")} className="min-h-12 w-full text-xl font-medium underline underline-offset-4">
            Hacerlo de nuevo
          </button>
        </div>
      )}

      {phase === "error" && (
        <div className="space-y-3">
          <p className="rounded-2xl bg-amarillo p-5 text-xl font-medium leading-snug" role="alert">{message}</p>
          <button type="button" onClick={() => setPhase("pick")} className={PRIMARY}>
            Probar de nuevo
          </button>
        </div>
      )}

      {recording && (
        <Recorder
          text={script}
          onClose={() => setRecording(false)}
          onUse={(file) => { setRecording(false); void handleFile(file); }}
        />
      )}

      <input ref={cameraRef} type="file" accept={accept} capture="environment" hidden onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galleryRef} type="file" accept={accept} hidden onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
