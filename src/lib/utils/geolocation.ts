export type GeolocationFailureReason =
  | "unsupported"
  | "denied"
  | "timeout"
  | "unavailable";

/** A partir de este radio de error la ubicación no sirve para ir a buscar a alguien. */
export const POOR_ACCURACY_M = 1000;
const GOOD_ACCURACY_M = 100;

export function describeAccuracy(meters: number): string {
  return meters >= 1000 ? `±${Math.round(meters / 1000)} km` : `±${Math.round(meters)} m`;
}

export type GeolocationResult =
  | { ok: true; latitude: number; longitude: number; accuracy: number }
  | { ok: false; reason: GeolocationFailureReason };

export function geolocationErrorMessage(reason: GeolocationFailureReason): string {
  switch (reason) {
    case "unsupported":
      return "Tu navegador no puede usar GPS en esta página. Probá con Chrome o Safari actualizado.";
    case "denied":
      return "El navegador bloqueó la ubicación. Revisá permisos del sitio sosme.com.ar en Ajustes.";
    case "timeout":
      return "El GPS tardó demasiado. Salí al aire libre o activá Wi‑Fi/datos e intentá de nuevo.";
    case "unavailable":
      return "No pudimos obtener una señal GPS ahora. Intentá de nuevo en unos segundos.";
  }
}

function mapGeolocationError(code: number): GeolocationFailureReason {
  if (code === GeolocationPositionError.PERMISSION_DENIED) return "denied";
  if (code === GeolocationPositionError.TIMEOUT) return "timeout";
  return "unavailable";
}

function toResult(pos: GeolocationPosition): GeolocationResult {
  return {
    ok: true,
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
  };
}

function unsupported(): boolean {
  if (typeof navigator === "undefined" || !navigator.geolocation) return true;
  return typeof window !== "undefined" && !window.isSecureContext;
}

function readPosition(options: PositionOptions): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (unsupported()) {
      resolve({ ok: false, reason: "unsupported" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toResult(pos)),
      (error) => resolve({ ok: false, reason: mapGeolocationError(error.code) }),
      options,
    );
  });
}

/**
 * Escucha el GPS un rato y se queda con la lectura más precisa: la primera
 * que entrega el teléfono suele venir de antenas o Wi‑Fi y errar por kilómetros.
 */
function readBestPosition(settleMs: number): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (unsupported()) {
      resolve({ ok: false, reason: "unsupported" });
      return;
    }

    let best: GeolocationPosition | null = null;
    let settle: number | undefined;
    let done = false;

    function finish(result: GeolocationResult) {
      if (done) return;
      done = true;
      window.clearTimeout(settle);
      window.clearTimeout(limit);
      navigator.geolocation.clearWatch(watchId);
      resolve(result);
    }

    // El tiempo máximo incluye lo que tarde la persona en aceptar el permiso.
    const limit = window.setTimeout(
      () => finish(best ? toResult(best) : { ok: false, reason: "timeout" }),
      20000,
    );

    // Las respuestas del GPS llegan siempre después de que watchId existe.
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos;
        if (best.coords.accuracy <= GOOD_ACCURACY_M) {
          finish(toResult(best));
        } else if (settle === undefined) {
          settle = window.setTimeout(() => finish(toResult(best!)), settleMs);
        }
      },
      (error) => {
        const reason = mapGeolocationError(error.code);
        if (reason === "denied" || !best) finish({ ok: false, reason });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });
}

/** Pide ubicación con reintento en modo menos exigente (mejor en interiores / iOS). */
export async function requestGeolocation({
  settleMs = 10000,
}: { settleMs?: number } = {}): Promise<GeolocationResult> {
  const accurate = await readBestPosition(settleMs);

  if (accurate.ok) return accurate;

  if (accurate.reason === "denied" || accurate.reason === "unsupported") {
    return accurate;
  }

  return readPosition({
    enableHighAccuracy: false,
    timeout: 25000,
    maximumAge: 60_000,
  });
}
