"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils/cn";
import { HamburgerButton } from "@/components/shared/HamburgerButton";

type MobileNavDrawerProps = {
  open: boolean;
  onClose: () => void;
  id: string;
  title?: string;
  hiddenFrom?: "lg" | "xl";
  children: ReactNode;
};

const hiddenClass = {
  lg: "mobile-nav-dialog--lg",
  xl: "mobile-nav-dialog--xl",
} as const;

export function MobileNavDrawer({
  open,
  onClose,
  id,
  title = "Menú",
  hiddenFrom = "xl",
  children,
}: MobileNavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const skipCloseEventRef = useRef(false);
  const hide = hiddenClass[hiddenFrom];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      skipCloseEventRef.current = true;
      dialog.showModal();
      skipCloseEventRef.current = false;
      return;
    }

    if (!open && dialog.open) {
      skipCloseEventRef.current = true;
      dialog.close();
      skipCloseEventRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onDialogClosed = () => {
      if (skipCloseEventRef.current) return;
      onClose();
    };

    dialog.addEventListener("close", onDialogClosed);
    dialog.addEventListener("cancel", onDialogClosed);
    return () => {
      dialog.removeEventListener("close", onDialogClosed);
      dialog.removeEventListener("cancel", onDialogClosed);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("mobile-nav-dialog", hide)}
      data-skip-nav-loading
    >
      <div className="flex h-full min-h-0 flex-col bg-white">
        <div className="flex items-center justify-between border-b border-violet-100 bg-gradient-to-r from-violet-50/80 to-white px-5 py-4">
          <span
            id={`${id}-title`}
            className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600"
          >
            {title}
          </span>
          <HamburgerButton open onClick={onClose} aria-label="Cerrar menú" />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </div>
    </dialog>
  );
}