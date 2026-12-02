"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Link2, QrCode, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

type ActivateProductDialogProps = {
  onClose: () => void;
};

const STEPS = [
  {
    icon: Camera,
    title: "Abrí la cámara",
    body: "Usá la cámara nativa del celular. No hace falta otra app.",
  },
  {
    icon: QrCode,
    title: "Escaneá el producto",
    body: "Apuntá al QR del collar, chapita o sticker que compraste.",
  },
  {
    icon: Link2,
    title: "Vinculá o creá",
    body: "En el enlace podés vincular un perfil que ya tengas (por ejemplo tu mascota) o crear uno nuevo.",
  },
] as const;

export function ActivateProductDialog({ onClose }: ActivateProductDialogProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activate-product-title"
    >
      <button
        type="button"
        className="fixed inset-0 bg-neutral-950/55 backdrop-blur-[2px]"
        aria-label="Cerrar"
        onClick={onClose}
      />
      <div className="relative flex max-h-[min(88dvh,640px)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-2xl shadow-violet-600/15">
        <div className="relative shrink-0 border-b border-violet-500/20 bg-gradient-to-br from-violet-600 to-indigo-700 px-5 py-4 text-white">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
              <QrCode className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pr-9">
              <h2
                id="activate-product-title"
                className="text-lg font-black leading-tight sm:text-xl"
              >
                Activar producto con la cámara
              </h2>
              <p className="mt-1 text-sm leading-snug text-violet-100">
                Escaneá el QR del collar o chapita para sumarlo a tu panel.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl text-violet-100 transition hover:bg-white/15 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-3.5 rounded-2xl border border-neutral-100 bg-neutral-50/90 p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-sm font-black text-white shadow-sm">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <step.icon
                      className="h-4 w-4 shrink-0 text-violet-700"
                      aria-hidden
                    />
                    <p className="font-bold text-neutral-900">{step.title}</p>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-600">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 flex gap-3 rounded-2xl border border-teal-200/80 bg-teal-50 px-4 py-3">
            <Smartphone
              className="mt-0.5 h-5 w-5 shrink-0 text-teal-800"
              aria-hidden
            />
            <p className="text-sm leading-relaxed text-teal-950">
              <span className="font-semibold">iPhone:</span> app Cámara.{" "}
              <span className="font-semibold">Android:</span> cámara o Google
              Lens.
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-neutral-500">
            Un QR = un producto físico. No generamos códigos paralelos.
          </p>
        </div>

        <div className="shrink-0 border-t border-neutral-100 bg-white px-5 py-4">
          <Button type="button" className="w-full rounded-2xl py-3" onClick={onClose}>
            Entendido
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}