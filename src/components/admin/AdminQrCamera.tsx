"use client";

import { useEffect, useRef, useState } from "react";

type QrScannerProps = {
  /** Se llama con cada QR leído. La cámara sigue abierta para escanear el siguiente. */
  onRead: (text: string) => void;
};

type NativeDetector = {
  detect: (source: HTMLCanvasElement) => Promise<{ rawValue: string }[]>;
};
type NativeDetectorClass = new (options: { formats: string[] }) => NativeDetector;

/** El lector del navegador (Android, algunas Mac) lee mejor que jsQR; Safari no lo trae. */
async function createReader(): Promise<(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => Promise<string | null>> {
  const Native = (window as unknown as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  const native = Native ? new Native({ formats: ["qr_code"] }) : null;
  const { default: jsQR } = await import("jsqr");

  return async (canvas, ctx) => {
    if (native) {
      const found = await native.detect(canvas).catch(() => []);
      if (found[0]?.rawValue) return found[0].rawValue;
    }
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(image.data, image.width, image.height)?.data || null;
  };
}

/** Cámara trasera leyendo QR. */
export function AdminQrCamera({ onRead }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onReadRef = useRef(onRead);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    onReadRef.current = onRead;
  }, [onRead]);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    // Evita repetir el mismo QR mientras sigue a la vista de la cámara.
    let lastText = "";
    let lastAt = 0;

    async function start() {
      try {
        const read = await createReader();
        stream = await navigator.mediaDevices.getUserMedia({
          // Sin pedir resolución llega 640×480 y un QR chico queda con muy pocos píxeles.
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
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
        const scan = async () => {
          if (stopped || !ctx) return;
          const side = Math.min(video.videoWidth, video.videoHeight);
          if (side) {
            // Se lee el mismo cuadrado central que se ve en pantalla.
            const size = Math.min(side, 1000);
            canvas.width = size;
            canvas.height = size;
            ctx.drawImage(
              video,
              (video.videoWidth - side) / 2,
              (video.videoHeight - side) / 2,
              side,
              side,
              0,
              0,
              size,
              size,
            );
            const text = await read(canvas, ctx);
            if (stopped) return;
            if (text && (text !== lastText || Date.now() - lastAt > 3000)) {
              lastText = text;
              lastAt = Date.now();
              setLast(text);
              onReadRef.current(text);
            } else if (text) {
              lastAt = Date.now();
            }
          }
          timer = window.setTimeout(() => void scan(), 200);
        };
        void scan();
      } catch {
        if (!stopped) {
          setError("No pudimos abrir la cámara. Dale permiso al navegador o escribí el código a mano.");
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
        {last
          ? "Leído. Apuntá al siguiente QR."
          : "Apuntá al QR; se agregan solos a la lista."}
      </p>
    </div>
  );
}
