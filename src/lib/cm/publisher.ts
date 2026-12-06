/**
 * Publicador de CM en la web: lo llama un cron cada 5 minutos (GitHub Actions → /api/cron/cm-publish).
 * Publica en Instagram las piezas aprobadas cuya fecha ya llegó, sin necesidad de la Mac.
 * - Como mucho un post y una story por pasada, y 5 minutos de separación (igual que antes).
 * - Los videos tardan en procesarse: la pieza queda "publicando" con su creation_id y la pasada siguiente la termina.
 * - El resultado queda en cm_publish (estado propio de la web) y la Mac lo copia a sus archivos al sincronizar.
 */
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { applyChanges, type CmMedia, type CmPieceData } from "@/lib/cm/types";
import { dataWithWebPublication, listPiecesWithPublication } from "@/lib/db/queries-cm";
import {
  createCarousel,
  createImage,
  createVideo,
  instagramConfigured,
  instagramUserId,
  publishContainer,
  waitContainer,
} from "@/lib/cm/instagram";

type IgState = NonNullable<CmPieceData["publicacion"]["instagram"]>;

const MAX_ATTEMPTS = 3;
const MIN_GAP_MS = 5 * 60_000;
/** Una pieza aprobada que quedó muy atrás no sale sola: así una vieja no se publica por sorpresa. */
const MAX_LATE_MS = 10 * 86_400_000;
const RUN_BUDGET_MS = Number(process.env.CM_PUBLISH_BUDGET_MS) || 50_000;
const LOCK_MS = 90_000;
const STUCK_MS = 30 * 60_000;

/** "2027-01-05 18:30" (hora de Argentina, sin horario de verano) → instante. */
export const argentinaDate = (value: string) => new Date(`${value.replace(" ", "T")}:00-03:00`);

export type PublishReport = {
  published: string[];
  stories: string[];
  continued: string[];
  errors: { id: string; error: string }[];
  skippedOld: string[];
  ignored?: string;
};

async function saveState(id: string, state: IgState) {
  const sql = getSql();
  await sql`
    INSERT INTO cm_publish (piece_id, instagram, updated_at) VALUES (${id}, ${JSON.stringify(state)}::jsonb, NOW())
    ON CONFLICT (piece_id) DO UPDATE SET instagram = EXCLUDED.instagram, updated_at = NOW()
  `;
}

async function takeLock(): Promise<boolean> {
  const sql = getSql();
  const until = new Date(Date.now() + LOCK_MS).toISOString();
  const rows = await sql`
    INSERT INTO cm_publish (piece_id, instagram) VALUES ('__lock__', ${JSON.stringify({ until })}::jsonb)
    ON CONFLICT (piece_id) DO UPDATE SET instagram = EXCLUDED.instagram
    WHERE (cm_publish.instagram->>'until')::timestamptz < NOW()
    RETURNING piece_id
  `;
  return rows.length > 0;
}

async function releaseLock() {
  const sql = getSql();
  await sql`UPDATE cm_publish SET instagram = ${JSON.stringify({ until: new Date(0).toISOString() })}::jsonb WHERE piece_id = '__lock__'`;
}

/** Link directo y público a un archivo de Drive, como lo va a bajar Instagram. */
async function publicUrl(driveId: string, kind: "image" | "video"): Promise<string> {
  const testBase = process.env.GOOGLE_DOWNLOAD_BASE;
  const candidates = testBase
    ? [`${testBase}/uc?export=download&id=${driveId}`]
    : kind === "video"
      ? [`https://drive.usercontent.google.com/download?id=${driveId}&export=download`, `https://drive.google.com/uc?export=download&id=${driveId}`]
      : [`https://lh3.googleusercontent.com/d/${driveId}`, `https://drive.google.com/uc?export=download&id=${driveId}`];
  for (const url of candidates) {
    try {
      const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20_000) });
      const type = response.headers.get("content-type") ?? "";
      await response.body?.cancel();
      if (response.ok && (type.startsWith(`${kind}/`) || (kind === "video" && type === "application/octet-stream"))) return url;
    } catch {}
  }
  throw new Error(`El archivo ${driveId} de Drive no se puede bajar como ${kind === "video" ? "video" : "imagen"} público`);
}

type Piece = { id: string; data: CmPieceData; media: CmMedia; state: IgState | undefined; hasWebRow: boolean };

/** Crea el contenedor de la publicación principal. */
async function createMain(userId: string, piece: Piece, deadline: number): Promise<string> {
  const { data, media } = piece;
  if (data.tipo === "reel") {
    if (!media.reel) throw new Error("El reel todavía no está en Drive (falta sincronizar desde la Mac)");
    return createVideo(userId, await publicUrl(media.reel, "video"), { media_type: "REELS", caption: data.caption, share_to_feed: "true" });
  }
  if (!media.images.length) throw new Error("La pieza todavía no tiene imágenes en Drive (falta sincronizar desde la Mac)");
  if (data.tipo === "story") return createImage(userId, await publicUrl(media.images[0], "image"), { media_type: "STORIES" });
  if (data.tipo === "carrusel" && media.images.length > 1) {
    const children: string[] = [];
    for (const driveId of media.images) {
      const child = await createImage(userId, await publicUrl(driveId, "image"), { is_carousel_item: "true" });
      if (!(await waitContainer(child, deadline))) throw new Error("Instagram tardó demasiado en procesar una imagen del carrusel");
      children.push(child);
    }
    return createCarousel(userId, children, data.caption);
  }
  return createImage(userId, await publicUrl(media.images[0], "image"), {
    caption: data.caption,
    ...(data.alt ? { alt_text: data.alt.slice(0, 1000) } : {}),
  });
}

async function advanceMain(piece: Piece, deadline: number, report: PublishReport) {
  const now = Date.now();
  let state: IgState = piece.state ?? { estado: "publicando" };
  try {
    const userId = await instagramUserId();
    if (!state.creation_id) {
      state = { estado: "publicando", desde: new Date(now).toISOString(), intentos: state.intentos };
      await saveState(piece.id, state);
      state.creation_id = await createMain(userId, piece, deadline);
      await saveState(piece.id, state);
    }
    if (!(await waitContainer(state.creation_id, deadline))) {
      report.continued.push(piece.id);
      return;
    }
    const result = await publishContainer(userId, state.creation_id);
    await saveState(piece.id, { estado: "publicada", cuando: new Date().toISOString(), id: result.id, link: result.link });
    report.published.push(piece.id);
  } catch (error) {
    const attempts = (state.intentos ?? 0) + 1;
    const message = (error as Error).message;
    await saveState(piece.id, {
      estado: "error",
      error: message,
      intentos: attempts,
      ...(attempts < MAX_ATTEMPTS ? { proximo_intento: new Date(Date.now() + attempts * 15 * 60_000).toISOString() } : {}),
    });
    report.errors.push({ id: piece.id, error: message });
  }
}

/** La story que acompaña a todo post, carrusel y reel (la pieza principal ya salió). */
async function advanceStory(piece: Piece, deadline: number, report: PublishReport) {
  const state = piece.state!;
  const history = state.historia ?? {};
  try {
    const userId = await instagramUserId();
    let creation = history.creation_id;
    if (!creation) {
      creation =
        piece.data.tipo === "reel"
          ? await createVideo(userId, await publicUrl(piece.media.reel!, "video"), { media_type: "STORIES" })
          : await createImage(userId, await publicUrl(piece.media.story!, "image"), { media_type: "STORIES" });
      await saveState(piece.id, { ...state, historia: { creation_id: creation } });
    }
    if (!(await waitContainer(creation, deadline))) {
      report.continued.push(`${piece.id} (story)`);
      return;
    }
    const result = await publishContainer(userId, creation);
    await saveState(piece.id, { ...state, historia: { id: result.id, cuando: new Date().toISOString() } });
    report.stories.push(piece.id);
  } catch (error) {
    await saveState(piece.id, { ...state, historia: { error: (error as Error).message } });
    report.errors.push({ id: `${piece.id} (story)`, error: (error as Error).message });
  }
}

export async function runCmPublisher(): Promise<PublishReport> {
  await ensureDeferredMigrations();
  const report: PublishReport = { published: [], stories: [], continued: [], errors: [], skippedOld: [] };
  if (!instagramConfigured()) return { ...report, ignored: "Falta IG_ACCESS_TOKEN" };
  if (!(await takeLock())) return { ...report, ignored: "Ya hay otra pasada en curso" };

  try {
    const deadline = Date.now() + RUN_BUDGET_MS;
    const now = Date.now();
    const pieces: Piece[] = (await listPiecesWithPublication())
      .map((row) => ({
        id: row.id,
        data: applyChanges(dataWithWebPublication(row), row.pending),
        media: row.media,
        state: dataWithWebPublication(row).publicacion.instagram,
        hasWebRow: Boolean(row.web_ig),
      }))
      .sort((a, b) => a.data.fecha.localeCompare(b.data.fecha) || a.id.localeCompare(b.id));

    const lastAt = (story: boolean) =>
      Math.max(
        0,
        ...pieces.flatMap((p) => {
          const times: number[] = [];
          if (p.state?.cuando && (p.data.tipo === "story") === story) times.push(Date.parse(p.state.cuando));
          if (story && p.state?.historia?.cuando) times.push(Date.parse(p.state.historia.cuando));
          return times;
        }),
      );
    let postFree = now - lastAt(false) >= MIN_GAP_MS;
    let storyFree = now - lastAt(true) >= MIN_GAP_MS;

    for (const piece of pieces) {
      if (Date.now() > deadline - Math.min(8_000, RUN_BUDGET_MS / 3)) break;
      const { data, state } = piece;
      if (!data.red.includes("instagram")) continue;

      // 1) Story pendiente de algo que la web ya publicó.
      if (state?.estado === "publicada" && piece.hasWebRow && data.tipo !== "story") {
        const hasFile = data.tipo === "reel" ? piece.media.reel : piece.media.story;
        const done = state.historia?.id || state.historia?.error;
        if (hasFile && !done && (storyFree || state.historia?.creation_id)) {
          storyFree = false;
          await advanceStory(piece, deadline, report);
        }
        continue;
      }

      if (data.estado !== "aprobada" || !data.fecha) continue;
      const due = argentinaDate(data.fecha).getTime();
      if (due > now) continue;
      if (state?.estado === "publicada") continue;
      if (now - due > MAX_LATE_MS) {
        report.skippedOld.push(piece.id);
        continue;
      }

      const isStory = data.tipo === "story";
      if (state?.estado === "publicando") {
        const since = state.desde ? Date.parse(state.desde) : 0;
        // Ya tiene contenedor: se sigue. Sin contenedor y trabada hace rato: se reintenta.
        if (state.creation_id || now - since > STUCK_MS) {
          await advanceMain(piece, deadline, report);
        }
        continue;
      }
      const retry = state?.estado === "error" && state.proximo_intento && Date.parse(state.proximo_intento) <= now;
      if (state && !retry) continue; // error definitivo: se reintenta a mano
      if (!(isStory ? storyFree : postFree)) continue;
      if (isStory) storyFree = false;
      else postFree = false;
      await advanceMain(piece, deadline, report);
    }
    return report;
  } finally {
    await releaseLock();
  }
}
