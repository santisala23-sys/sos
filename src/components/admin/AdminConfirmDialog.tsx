"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { adminUi } from "@/components/admin/adminUi";
import { cn } from "@/lib/utils/cn";

export function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, loading, onCancel]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        className={adminUi.panelOverlay}
        aria-label="Cerrar"
        disabled={loading}
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-desc"
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-petroleo/10 bg-white shadow-2xl"
      >
        <div
          className={cn(
            "px-6 py-5",
            destructive ? "bg-red-50 text-red-950" : "bg-celeste text-petroleo",
          )}
        >
          <h2 id="admin-confirm-title" className="text-lg font-semibold">
            {title}
          </h2>
        </div>

        <div id="admin-confirm-desc" className="px-6 py-5 text-sm leading-relaxed text-neutral-700">
          {description}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-petroleo/10 bg-crema px-6 py-4">
          <button type="button" disabled={loading} onClick={onCancel} className={adminUi.secondaryBtn}>
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={cn(
              destructive
                ? "inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-600 bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5 disabled:opacity-60"
                : adminUi.primaryBtn,
            )}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Un momento…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}