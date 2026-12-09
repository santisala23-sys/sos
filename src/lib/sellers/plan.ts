/**
 * Plan mensual de vendedores. Lo escribe Claude junto con el plan de CM, pero es otro archivo:
 * reutiliza las placas de CM (por el id de la pieza) y decide sus propios días y tareas.
 */
import { parseDriveId } from "@/lib/google/drive";

export type PlanShare = {
  key: string;
  day: string;
  title: string;
  piece: string;
  format: "auto" | "imagenes" | "story" | "reel";
  text: string;
};

export type PlanRecordStep = { title: string; help: string; example: string | null };

export type PlanRecord = {
  key: string;
  due: string;
  title: string;
  intro: string;
  steps: PlanRecordStep[];
  /** Nombre del vendedor; null = para todos. */
  seller: string | null;
};

export type SellerPlan = { month: string; shares: PlanShare[]; records: PlanRecord[] };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const KEY = /^[a-z0-9][a-z0-9-]{0,78}$/;
const str = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length <= max ? value.trim() : null;

/** Acepta el JSON del mes: { mes, compartir: [...], grabar: [...] }. Devuelve el primer error en castellano. */
export function parseSellerPlan(raw: unknown): { ok: true; plan: SellerPlan } | { ok: false; error: string } {
  const body = raw as Record<string, unknown> | null;
  const month = typeof body?.mes === "string" && /^\d{4}-\d{2}$/.test(body.mes) ? body.mes : null;
  if (!month) return { ok: false, error: "Falta el mes (ej: \"2027-01\")" };
  const share = Array.isArray(body?.compartir) ? (body!.compartir as Record<string, unknown>[]) : [];
  const record = Array.isArray(body?.grabar) ? (body!.grabar as Record<string, unknown>[]) : [];
  if (share.length + record.length === 0) return { ok: false, error: "El plan no tiene tareas" };
  if (share.length > 80 || record.length > 40) return { ok: false, error: "El plan tiene demasiadas tareas" };

  const keys = new Set<string>();
  const shares: PlanShare[] = [];
  for (const [i, item] of share.entries()) {
    const where = `compartir #${i + 1}`;
    const key = str(item.clave, 80);
    const title = str(item.titulo, 120);
    const text = str(item.texto ?? "", 2000);
    const piece = str(item.pieza, 120);
    const format = ["imagenes", "story", "reel"].includes(String(item.formato)) ? (item.formato as PlanShare["format"]) : "auto";
    if (!key || !KEY.test(key)) return { ok: false, error: `${where}: la clave son letras minúsculas, números y guiones` };
    if (keys.has(`c-${key}`)) return { ok: false, error: `${where}: la clave "${key}" está repetida` };
    keys.add(`c-${key}`);
    if (typeof item.fecha !== "string" || !DAY.test(item.fecha) || !item.fecha.startsWith(month)) {
      return { ok: false, error: `${where}: la fecha tiene que ser de ${month} (AAAA-MM-DD)` };
    }
    if (!title) return { ok: false, error: `${where}: falta el título` };
    if (text === null) return { ok: false, error: `${where}: el texto es muy largo` };
    if (!piece) return { ok: false, error: `${where}: falta el id de la pieza de CM` };
    shares.push({ key, day: item.fecha, title, piece, format, text });
  }

  const records: PlanRecord[] = [];
  for (const [i, item] of record.entries()) {
    const where = `grabar #${i + 1}`;
    const key = str(item.clave, 80);
    const title = str(item.titulo, 120);
    const intro = str(item.intro ?? "", 500);
    if (!key || !KEY.test(key)) return { ok: false, error: `${where}: la clave son letras minúsculas, números y guiones` };
    if (keys.has(`g-${key}`)) return { ok: false, error: `${where}: la clave "${key}" está repetida` };
    keys.add(`g-${key}`);
    if (typeof item.entrega !== "string" || !DAY.test(item.entrega)) {
      return { ok: false, error: `${where}: la fecha de entrega es AAAA-MM-DD` };
    }
    if (!title) return { ok: false, error: `${where}: falta el título` };
    if (intro === null) return { ok: false, error: `${where}: la explicación es muy larga` };
    const rawSteps = Array.isArray(item.pasos) ? (item.pasos as Record<string, unknown>[]) : [];
    if (rawSteps.length < 1 || rawSteps.length > 20) return { ok: false, error: `${where}: tiene que tener de 1 a 20 pasos` };
    const steps: PlanRecordStep[] = [];
    for (const [j, step] of rawSteps.entries()) {
      const stepTitle = str(step.titulo, 120);
      const help = str(step.ayuda ?? "", 400);
      const example = typeof step.ejemplo === "string" && step.ejemplo.trim() ? parseDriveId(step.ejemplo) : null;
      if (!stepTitle || help === null) return { ok: false, error: `${where}, paso ${j + 1}: revisá el título y la ayuda` };
      if (typeof step.ejemplo === "string" && step.ejemplo.trim() && !example) {
        return { ok: false, error: `${where}, paso ${j + 1}: el ejemplo no es un link de Drive` };
      }
      steps.push({ title: stepTitle, help, example });
    }
    const seller = str(item.para ?? "", 60);
    if (seller === null) return { ok: false, error: `${where}: revisá el nombre en "para"` };
    records.push({ key, due: item.entrega, title, intro, steps, seller: seller || null });
  }
  return { ok: true, plan: { month, shares, records } };
}

/** El texto de la publicación con el cupón de la persona. */
export function fillCoupon(text: string, coupon: string): string {
  return text.replaceAll("{cupon}", coupon);
}
