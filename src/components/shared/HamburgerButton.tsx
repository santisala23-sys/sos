"use client";

import { memo, useCallback } from "react";
import { cn } from "@/lib/utils/cn";

type HamburgerButtonProps = {
  open: boolean;
  onClick: () => void;
  className?: string;
  controls?: string;
  "aria-label"?: string;
};

export const HamburgerButton = memo(function HamburgerButton({
  open,
  onClick,
  className,
  controls,
  "aria-label": ariaLabel = open ? "Cerrar menú" : "Abrir menú",
}: HamburgerButtonProps) {
  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    },
    [onClick],
  );

  return (
    <button
      type="button"
      data-skip-nav-loading
      className={cn(
        "relative isolate inline-flex h-11 w-11 shrink-0 touch-manipulation select-none items-center justify-center rounded-xl border border-violet-200/80 bg-white text-violet-700 shadow-sm",
        "transition-[background-color,border-color,box-shadow,transform] duration-100 ease-out",
        "hover:bg-violet-50 active:scale-[0.98] motion-reduce:active:scale-100",
        open && "border-violet-400 bg-violet-50 shadow-md shadow-violet-500/15",
        className,
      )}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={ariaLabel}
      onClick={handleClick}
    >
      <span className="relative block h-[18px] w-[22px]" aria-hidden>
        <span
          className={cn(
            "absolute left-1/2 block h-[2.5px] w-[22px] -translate-x-1/2 rounded-full bg-current",
            "origin-center transition-[transform,top] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            open ? "top-[8px] rotate-45" : "top-0",
          )}
        />
        <span
          className={cn(
            "absolute left-1/2 top-[8px] block h-[2.5px] w-[22px] -translate-x-1/2 rounded-full bg-current",
            "origin-center transition-[transform,opacity] duration-100 ease-out motion-reduce:transition-none",
            open ? "scale-0 opacity-0" : "scale-100 opacity-100",
          )}
        />
        <span
          className={cn(
            "absolute left-1/2 block h-[2.5px] w-[22px] -translate-x-1/2 rounded-full bg-current",
            "origin-center transition-[transform,top] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            open ? "top-[8px] -rotate-45" : "top-[16px]",
          )}
        />
      </span>
    </button>
  );
});