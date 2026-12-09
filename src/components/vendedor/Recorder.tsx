"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, RotateCcw, SwitchCamera, X } from "lucide-react";

const BIG = "flex min-h-16 w-full items-center justify-center gap-3 rounded-full px-6 text-xl font-medium";
const MAX_SECONDS = 60;
const TYPES = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

type Phase = "starting" | "ready" | "countdown" | "recording" | "review" | "error";

export function canRecordInBrowser() {
  return typeof window !== "undefined" && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;
}

/** Graba con la frase en pantalla. La letra se ve arriba, cerca de la cámara, y no queda en el video. */
export function Recorder({ text, onUse, onClose }: {
  text: string;
  onUse: (file: File) => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("starting");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [count, setCount] = useState(3);
  const [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<{ file: File; url: string } | null>(null);
  const liveRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((track) => track.stop());
        streamRef.current = stream;
        if (liveRef.current) liveRef.current.srcObject = stream;
        setPhase("ready");
      })
      .catch(() => !cancelled && setPhase("error"));
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [facing, stopCamera]);

  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);

  const start = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return setPhase("error");
    const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      const type = (recorder.mimeType || mimeType || "video/mp4").split(";")[0]!;
      const file = new File(chunks, `toma.${type.endsWith("webm") ? "webm" : "mp4"}`, { type });
      setTake({ file, url: URL.createObjectURL(file) });
      setPhase("review");
    };
    recorderRef.current = recorder;
    recorder.start();
    setSeconds(0);
    setPhase("recording");
  }, []);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  useEffect(() => {
    if (phase === "countdown") {
      const timer = window.setTimeout(() => (count > 1 ? setCount(count - 1) : start()), 1000);
      return () => window.clearTimeout(timer);
    }
    if (phase === "recording") {
      const timer = window.setTimeout(() => (seconds + 1 >= MAX_SECONDS ? stop() : setSeconds(seconds + 1)), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [phase, count, seconds, start, stop]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Grabar">
      <video
        ref={liveRef}
        autoPlay
        muted
        playsInline
        className={`absolute inset-0 h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""} ${take && phase === "review" ? "invisible" : ""}`}
      />
      {phase === "review" && take && (
        <video src={take.url} controls autoPlay playsInline className="absolute inset-0 h-full w-full object-contain" />
      )}

      <div className="relative flex items-start gap-3 p-4">
        {phase !== "review" && phase !== "error" ? (
          <p className="flex-1 rounded-3xl bg-black/65 p-4 text-center text-3xl font-medium leading-snug text-white">{text}</p>
        ) : (
          <span className="flex-1" />
        )}
        <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-petroleo">
          <X className="h-7 w-7" aria-hidden />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center">
        {phase === "countdown" && <span className="text-9xl font-medium text-white drop-shadow-lg" aria-live="assertive">{count}</span>}
      </div>

      <div className="relative space-y-3 p-4 pb-8">
        {phase === "starting" && <p className="text-center text-xl font-medium text-white">Abriendo la cámara… Si te pregunta, tocá «Permitir».</p>}

        {phase === "ready" && (
          <>
            <button type="button" onClick={() => { setCount(3); setPhase("countdown"); }} className={`${BIG} bg-red-600 text-white`}>
              <span className="h-6 w-6 rounded-full bg-white" aria-hidden />
              Grabar
            </button>
            <button type="button" onClick={() => { setPhase("starting"); setFacing(facing === "user" ? "environment" : "user"); }} className={`${BIG} bg-white/90 text-petroleo`}>
              <SwitchCamera className="h-7 w-7" aria-hidden />
              Dar vuelta la cámara
            </button>
          </>
        )}

        {phase === "recording" && (
          <button type="button" onClick={stop} className={`${BIG} bg-white text-red-700`}>
            <span className="h-6 w-6 rounded-md bg-red-600" aria-hidden />
            Listo ({seconds} s)
          </button>
        )}

        {phase === "review" && take && (
          <>
            <button type="button" onClick={() => { stopCamera(); onUse(take.file); }} className={`${BIG} bg-violeta text-crema`}>
              <Check className="h-7 w-7" aria-hidden />
              Usar este
            </button>
            <button type="button" onClick={() => { setTake(null); setPhase("ready"); }} className={`${BIG} bg-white text-petroleo`}>
              <RotateCcw className="h-7 w-7" aria-hidden />
              Grabar de nuevo
            </button>
          </>
        )}

        {phase === "error" && (
          <>
            <p className="rounded-2xl bg-amarillo p-4 text-xl font-medium leading-snug text-petroleo" role="alert">
              No pudimos abrir la cámara acá. Tocá «Volver» y usá «Grabar con la cámara del celular».
            </p>
            <button type="button" onClick={onClose} className={`${BIG} bg-white text-petroleo`}>Volver</button>
          </>
        )}
      </div>
    </div>
  );
}
