"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, PawPrint, Sparkles } from "lucide-react";
import { botonContorno, botonPrimario, wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

const PREVIEW_SRC = "/images/personalizacion/llavero-mascota-preview.jpg";
const MAX_NAME_LENGTH = 14;

/** Zona inferior del disco donde va el grabado (porcentaje del alto del arte). */
const NAME_TOP_PERCENT = 37.1;
const NAME_WIDTH_PERCENT = 34;

function normalizePetName(value: string) {
  return value.replace(/\s+/g, " ").trimStart().slice(0, MAX_NAME_LENGTH);
}

export function PersonalizacionLlavero() {
  const [name, setName] = useState("");

  const displayName = useMemo(() => normalizePetName(name), [name]);
  const previewLabel = displayName || "Nombre";

  const nameFontSize = useMemo(() => {
    const len = displayName.length || 6;
    if (len <= 5) return "clamp(14px, 4.8vw, 26px)";
    if (len <= 9) return "clamp(12px, 4.1vw, 22px)";
    return "clamp(10px, 3.4vw, 17px)";
  }, [displayName.length]);

  return (
    <div className="flex-1 bg-crema pb-20 pt-6 text-petroleo sm:pt-10">
      <div className={wrap}>
        <Link
          href="/tienda"
          className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-violet-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver a la tienda
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start lg:gap-14">
          <header className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-violet-700">
              <Sparkles className="h-4 w-4" aria-hidden />
              Personalización
            </p>
            <h1 className="titulo-marca mt-3 text-[clamp(36px,5vw,56px)] leading-[1.05]">
              Personalizá tu llavero
            </h1>
            <p className="mt-4 text-lg font-light leading-relaxed text-petroleo/85">
              En lugar de la palabra <span className="font-semibold">SOSme</span>, grabamos el{" "}
              <span className="font-semibold">nombre o apodo</span> de tu mascota en el llavero con
              patita. Escribí abajo y mirá cómo quedaría en el producto.
            </p>

            <div className="mt-8 rounded-3xl border-2 border-violet-200/80 bg-white/80 p-6 shadow-sm">
              <label htmlFor="pet-name" className="flex items-center gap-2 text-sm font-semibold text-petroleo">
                <PawPrint className="h-4 w-4 text-violet-600" aria-hidden />
                Nombre o apodo
              </label>
              <input
                id="pet-name"
                type="text"
                autoComplete="off"
                value={name}
                onChange={(event) => setName(normalizePetName(event.target.value))}
                placeholder="Ej. Luna, Tomi, Negrita…"
                className="mt-3 w-full rounded-2xl border-2 border-violet-100 bg-crema px-4 py-3.5 text-lg font-semibold text-petroleo outline-none ring-violet-400 transition placeholder:font-normal placeholder:text-neutral-400 focus:border-violet-400 focus:ring-2"
                maxLength={MAX_NAME_LENGTH}
              />
              <p className="mt-2 text-xs text-neutral-500">
                Hasta {MAX_NAME_LENGTH} caracteres · Sin emojis por ahora
              </p>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-neutral-600">
              Es una vista previa para que veas la ubicación del texto. Más adelante vas a poder
              guardar el nombre al comprar el llavero en la tienda.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/tienda" className={botonPrimario}>
                Ver productos
              </Link>
              <Link href="/servicios/mascotas" className={botonContorno}>
                Chapas y collares
              </Link>
            </div>
          </header>

          <LlaveroPreviewPanel
            previewLabel={previewLabel}
            displayName={displayName}
            nameFontSize={nameFontSize}
          />
        </div>
      </div>
    </div>
  );
}

function LlaveroPreviewPanel({
  previewLabel,
  displayName,
  nameFontSize,
}: {
  previewLabel: string;
  displayName: string;
  nameFontSize: string;
}) {
  return (
    <div aria-labelledby="preview-heading" className="lg:sticky lg:top-24">
      <h2 id="preview-heading" className="sr-only">
        Vista previa del grabado
      </h2>
      <div className="overflow-hidden rounded-[2rem] border-2 border-violet-200/70 bg-gradient-to-b from-sky-100/50 to-white shadow-lg shadow-violet-200/30">
        <div className="relative mx-auto w-full max-w-[380px]">
          <Image
            src={PREVIEW_SRC}
            alt="Llavero circular celeste con patita y texto Escaneame; vista previa del grabado con el nombre de la mascota"
            width={686}
            height={1024}
            priority
            className="h-auto w-full select-none"
            sizes="(max-width: 1024px) 90vw, 380px"
          />
          {/* Tapamos el grabado «SOSme» del foto stock */}
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-sm"
            style={{
              top: `${NAME_TOP_PERCENT - 0.35}%`,
              width: `${NAME_WIDTH_PERCENT + 4}%`,
              height: "3.8%",
              background: "linear-gradient(180deg, #a4cce0 0%, #8fbdd6 52%, #7eb3cf 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
            }}
            aria-hidden
          />
          <p
            className={cn(
              "pointer-events-none absolute left-1/2 w-[34%] -translate-x-1/2 text-center font-black leading-none tracking-tight text-white",
              !displayName && "opacity-40",
            )}
            style={{
              top: `${NAME_TOP_PERCENT}%`,
              fontSize: nameFontSize,
              textShadow:
                "0 1px 0 rgba(255,255,255,0.45), 0 -1px 2px rgba(30,80,110,0.35), 0 2px 4px rgba(30,80,110,0.2)",
            }}
            aria-live="polite"
          >
            {previewLabel}
          </p>
        </div>
        <p className="border-t border-violet-100 bg-white/90 px-4 py-3 text-center text-xs text-neutral-600">
          Vista previa ilustrativa. El grabado real puede variar levemente en tamaño y tipografía.
        </p>
      </div>
    </div>
  );
}