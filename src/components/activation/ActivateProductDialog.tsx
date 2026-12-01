"use client";

import { X } from "lucide-react";
import { ActivateWithCameraHint } from "@/components/activation/ActivateWithCameraHint";
import { Button } from "@/components/ui/Button";

type ActivateProductDialogProps = {
  onClose: () => void;
};

export function ActivateProductDialog({ onClose }: ActivateProductDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activate-product-title"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Cerrar"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[min(92dvh,720px)] w-full overflow-y-auto rounded-t-[1.75rem] border border-violet-100/90 bg-gradient-to-b from-white via-white to-violet-50/40 p-5 shadow-2xl sm:max-w-lg sm:rounded-[1.75rem] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-500 shadow-sm ring-1 ring-neutral-200/80 transition hover:bg-white hover:text-neutral-800"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
        <div id="activate-product-title" className="pt-2">
          <ActivateWithCameraHint variant="loggedIn" />
        </div>
        <Button
          type="button"
          className="mt-6 w-full rounded-2xl"
          onClick={onClose}
        >
          Entendido
        </Button>
      </div>
    </div>
  );
}