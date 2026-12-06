"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download, Share2 } from "lucide-react";
import type { ShareMedia } from "@/lib/db/queries-seller-plan";

const BIG = "flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 px-6 text-xl font-medium disabled:opacity-60";
const PRIMARY = `${BIG} border-violeta bg-violeta text-crema`;
const SECONDARY = `${BIG} border-petroleo bg-white text-petroleo`;

type Props = { id: string; title: string; caption: string; media: ShareMedia[]; done: boolean };

/** La placa del día: se ve, se comparte con el menú del celular y se marca como hecha. */
export function ShareScreen({ id, title, caption, media, done }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = (n: number) => `/api/vendedor/compartir/${id}/archivo/${n}`;

  async function share() {
    setMessage(null);
    setBusy(true);
    try {
      if (caption) await navigator.clipboard.writeText(caption).catch(() => undefined);
      const files = await Promise.all(
        media.map(async (item, n) => {
          const res = await fetch(url(n));
          if (!res.ok) throw new Error("No pudimos traer el archivo. Probá de nuevo.");
          const blob = await res.blob();
          const ext = item.kind === "video" ? "mp4" : "jpg";
          return new File([blob], `sosme-${n + 1}.${ext}`, { type: blob.type });
        }),
      );
      if (navigator.canShare?.({ files })) {
        await navigator.share({ files, text: caption || undefined });
        setMessage(caption ? "El texto ya está copiado: pegalo en tu publicación." : null);
      } else {
        setMessage("Tu celular no puede compartir desde acá. Tocá «Descargar» y subilo a Instagram.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage(error instanceof Error ? error.message : "No se pudo compartir");
      }
    } finally {
      setBusy(false);
    }
  }

  async function markDone() {
    setBusy(true);
    const res = await fetch(`/api/vendedor/compartir/${id}/hecho`, { method: "POST" });
    if (res.ok) {
      router.push("/vendedor");
      router.refresh();
    } else {
      setMessage("No se pudo guardar. Probá de nuevo.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Link href="/vendedor" className="inline-flex min-h-12 items-center gap-2 text-xl font-medium underline underline-offset-4">
        <ArrowLeft className="h-6 w-6" aria-hidden />
        Volver
      </Link>
      <h1 className="text-4xl font-medium leading-tight">{title}</h1>

      <div className="space-y-3">
        {media.map((item, n) =>
          item.kind === "video" ? (
            <video key={item.id} src={url(n)} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={item.id} src={url(n)} alt={`${title} ${n + 1}`} className="w-full rounded-2xl bg-celeste" />
          ),
        )}
      </div>

      {caption && (
        <div className="rounded-2xl bg-white p-4">
          <p className="text-lg font-medium">El texto para tu publicación</p>
          <p className="mt-1 whitespace-pre-line text-xl font-light leading-snug">{caption}</p>
        </div>
      )}

      {done ? (
        <p className="flex items-center gap-3 rounded-2xl bg-menta p-5 text-2xl font-medium">
          <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden />
          Ya lo compartiste. ¡Gracias!
        </p>
      ) : (
        <>
          <button type="button" onClick={() => void share()} disabled={busy} className={PRIMARY}>
            <Share2 className="h-7 w-7" aria-hidden />
            Compartir
          </button>
          {media.length === 1 && (
            <a href={url(0)} download={`sosme.${media[0]!.kind === "video" ? "mp4" : "jpg"}`} className={SECONDARY}>
              <Download className="h-7 w-7" aria-hidden />
              Descargar
            </a>
          )}
          <button type="button" onClick={() => void markDone()} disabled={busy} className={SECONDARY}>
            Ya lo compartí
          </button>
        </>
      )}
      {message && <p className="rounded-2xl bg-amarillo p-4 text-xl font-medium leading-snug" role="status">{message}</p>}
    </div>
  );
}
