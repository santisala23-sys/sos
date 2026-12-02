"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
  lg: "lg:hidden",
  xl: "xl:hidden",
} as const;

const PANEL_MOTION =
  "transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";
const BACKDROP_MOTION =
  "transition-opacity duration-150 ease-out motion-reduce:transition-none";

export function MobileNavDrawer({
  open,
  onClose,
  id,
  title = "Menú",
  hiddenFrom = "xl",
  children,
}: MobileNavDrawerProps) {
  const hide = hiddenClass[hiddenFrom];
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    const previousPaddingRight = html.style.paddingRight;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    html.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      html.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      html.style.overflow = previousOverflow;
      html.style.paddingRight = previousPaddingRight;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <>
      <button
        type="button"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        data-skip-nav-loading
        className={cn(
          "fixed inset-0 z-[65] touch-manipulation bg-neutral-950/40",
          BACKDROP_MOTION,
          hide,
          open
            ? "visible opacity-100"
            : "pointer-events-none invisible opacity-0",
        )}
        onClick={onClose}
      />

      <aside
        id={id}
        role="dialog"
        aria-modal={open}
        aria-hidden={!open}
        className={cn(
          "fixed right-0 top-0 z-[66] flex h-[100dvh] w-[min(100vw,19.5rem)] flex-col bg-white shadow-[-12px_0_40px_rgba(91,33,182,0.12)]",
          PANEL_MOTION,
          "[contain:layout_paint]",
          hide,
          open
            ? "visible pointer-events-auto translate-x-0 will-change-transform"
            : "pointer-events-none invisible translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-violet-100 bg-gradient-to-r from-violet-50/80 to-white px-5 py-4">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">
            {title}
          </span>
          <HamburgerButton open onClick={onClose} aria-label="Cerrar menú" />
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </aside>
    </>,
    document.body,
  );
}