"use client";

import { useEffect, useRef, useState } from "react";

type QrScannerProps = {
  /** Devuelve true si el texto leído sirve; si no, se sigue buscando. */
  onRead: (text: string) => boolean;
};

/** Cámara trasera leyendo QR. Usa jsQR porque Safari no trae lector propio. */
export function QrScanner({ onRead }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onReadRef = useRef(onRead);
  const [error, setError] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  useEffect(() => {
    onReadRef.current = onRead;
  }, [onRead]);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;

    async function start() {
      try {
        const { default: jsQR } = await import("jsqr");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        const video = videoRef.current;
        // Si se cerró mientras se pedía el permiso, hay que apagar la cámara igual.
        if (stopped || !video) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const scan = () => {
          if (stopped || !ctx) return;
          if (video.videoWidth) {
            const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
            canvas.width = Math.round(video.videoWidth * scale);
            canvas.height = Math.round(video.videoHeight * scale);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const found = jsQR(image.data, image.width, image.height);
            if (found?.data) {
              if (onReadRef.current(found.data)) return;
              setRejected(true);
            }
          }
          timer = window.setTimeout(scan, 200);
        };
        scan();
      } catch {
        if (!stopped) {
          setError("No pudimos abrir la cámara. Dale permiso al navegador o escribí el código.");
        }
      }
    }

    void start();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (error) {
    return <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>;
  }

  return (
    <div>
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Cámara para escanear el QR"
        className="aspect-square w-full rounded-2xl bg-neutral-900 object-cover"
      />
      <p role="status" className="mt-2 text-center text-sm text-neutral-600">
        {rejected
          ? "Ese QR no es de un producto SOSme para activar. Probá con otro."
          : "Apuntá al QR del producto nuevo."}
      </p>
    </div>
  );
}
