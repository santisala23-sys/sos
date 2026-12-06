"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, MessageCircle, Pause, Play, Plus, Trash2 } from "lucide-react";
import { AdminEmptyState, AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { AdminContentRequest, SellerRequestStatus } from "@/lib/db/queries-sellers";
import { driveImageUrl } from "@/lib/cm/types";
import { cn } from "@/lib/utils/cn";

type SellerItem = {
  id: string;
  name: string;
  coupon_code: string;
  active: boolean;
  last_seen_at: string | null;
  pending: number;
  waiting: number;
  published: number;
};

const STATUS_LABEL: Record<SellerRequestStatus, string> = {
  todo: "Para hacer",
  uploaded: "Subido: falta revisar",
  editing: "En edición",
  review: "En revisión",
  ready: "Lista",
  published: "Publicada",
  redo: "Pidió repetir",
};

const STATUS_TONE: Record<SellerRequestStatus, string> = {
  todo: "bg-neutral-100 text-neutral-700",
  uploaded: "bg-amarillo text-petroleo",
  editing: "bg-celeste text-petroleo",
  review: "bg-celeste text-petroleo",
  ready: "bg-menta text-petroleo",
  published: "bg-petroleo text-crema",
  redo: "bg-red-100 text-red-800",
};

async function call<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Algo salió mal");
  return data;
}

function LinkBox({ name, link }: { name: string; link: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Hola ${name}! Este es tu link para entrar a tu panel de SOSme: ${link}`;
  return (
    <div className="space-y-3 rounded-2xl border border-menta bg-menta/40 p-4">
      <p className="text-sm font-medium text-petroleo">
        Link de {name}. Guardalo o mandalo ahora: no se vuelve a mostrar (si se pierde, generás uno nuevo).
      </p>
      <p className="break-all rounded-xl bg-white px-3 py-2 text-xs text-neutral-700">{link}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={adminUi.secondaryBtn}
          onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copiado" : "Copiar link"}
        </button>
        <a
          className={adminUi.primaryBtn}
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle className="h-4 w-4" />
          Mandar por WhatsApp
        </a>
      </div>
    </div>
  );
}

function SellersTab({ sellers, reload }: { sellers: SellerItem[]; reload: () => void }) {
  const [name, setName] = useState("");
  const [coupon, setCoupon] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await call<{ seller: SellerItem; link: string }>("/api/admin/sellers", "POST", {
        name,
        coupon: coupon || undefined,
      });
      setLinks((current) => ({ ...current, [data.seller.id]: data.link }));
      setName("");
      setCoupon("");
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, body: object) {
    setError(null);
    try {
      const data = await call<{ link: string | null }>(`/api/admin/sellers/${id}`, "PATCH", body);
      if (data.link) setLinks((current) => ({ ...current, [id]: data.link! }));
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={create} className={cn(adminUi.card, "space-y-3")}>
        <p className={adminUi.sectionTitle}>Invitar a un vendedor</p>
        <p className={adminUi.cardSubtitle}>
          Entra con un link personal, sin contraseña. El cupón se arma con el nombre; podés elegir otro.
        </p>
        <div className="flex flex-wrap gap-3">
          <input className={cn(adminUi.inputPlain, "min-w-[12rem] flex-1")} placeholder="Nombre (ej: Cata)" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          <input className={cn(adminUi.inputPlain, "w-44")} placeholder="Cupón (opcional)" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} maxLength={20} />
          <button type="submit" disabled={busy} className={adminUi.primaryBtn}>
            <Plus className="h-4 w-4" />
            Invitar
          </button>
        </div>
        {error && <p className={adminUi.alertError}>{error}</p>}
      </form>

      {sellers.length === 0 ? (
        <AdminEmptyState>Todavía no invitaste a nadie.</AdminEmptyState>
      ) : (
        sellers.map((seller) => (
          <div key={seller.id} className={cn(adminUi.card, "space-y-3", !seller.active && "opacity-70")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-medium text-petroleo">
                  {seller.name} {!seller.active && <span className="text-sm font-normal text-neutral-500">· pausado</span>}
                </p>
                <p className="text-sm text-neutral-600">
                  Cupón <strong>{seller.coupon_code}</strong> · {seller.pending} para hacer · {seller.waiting} en revisión · {seller.published} publicadas
                </p>
                <p className="text-xs text-neutral-500">
                  {seller.last_seen_at ? `Entró por última vez el ${new Date(seller.last_seen_at).toLocaleDateString("es-AR")}` : "Todavía no entró"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={adminUi.editBtn} onClick={() => void patch(seller.id, { newLink: true })}>
                  <Link2 className="h-3.5 w-3.5" />
                  Link nuevo
                </button>
                <button type="button" className={adminUi.editBtn} onClick={() => void patch(seller.id, { active: !seller.active })}>
                  {seller.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {seller.active ? "Pausar" : "Reactivar"}
                </button>
              </div>
            </div>
            {links[seller.id] && <LinkBox name={seller.name} link={links[seller.id]!} />}
          </div>
        ))
      )}
    </div>
  );
}

type StepDraft = { title: string; instruction: string; example: string };
const emptyStep = (): StepDraft => ({ title: "", instruction: "", example: "" });

function NewRequestForm({ sellers, onCreated }: { sellers: SellerItem[]; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [kind, setKind] = useState<"video" | "foto">("video");
  const [date, setDate] = useState("");
  const [steps, setSteps] = useState<StepDraft[]>([emptyStep()]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setStep = (i: number, patch: Partial<StepDraft>) =>
    setSteps((current) => current.map((s, index) => (index === i ? { ...s, ...patch } : s)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await call("/api/admin/content-requests", "POST", {
        title, intro, kind, suggestedDate: date || null, steps, sellerIds: chosen,
      });
      setTitle(""); setIntro(""); setDate(""); setSteps([emptyStep()]); setChosen([]);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={cn(adminUi.card, "space-y-4")}>
      <p className={adminUi.sectionTitle}>Nuevo pedido de contenido</p>
      <p className={adminUi.cardSubtitle}>
        Dividilo en cortes cortos, uno por pantalla. Frases simples, un solo paso por corte.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={adminUi.inputPlain} placeholder="Título (ej: Mostrá el collar)" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        <div className="flex gap-3">
          <select className={cn(adminUi.inputPlain, "flex-1")} value={kind} onChange={(e) => setKind(e.target.value as "video" | "foto")}>
            <option value="video">Videos</option>
            <option value="foto">Fotos</option>
          </select>
          <input type="date" className={cn(adminUi.inputPlain, "flex-1")} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Fecha sugerida" />
        </div>
      </div>
      <textarea className={cn(adminUi.inputPlain, "w-full")} rows={2} placeholder="Explicación corta para el vendedor (opcional)" value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={500} />

      <div className="space-y-3">
        {steps.map((step, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-petroleo/10 bg-celeste/30 p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-petroleo">Corte {i + 1}</p>
              {steps.length > 1 && (
                <button type="button" className="text-neutral-500 hover:text-red-700" aria-label={`Quitar corte ${i + 1}`} onClick={() => setSteps((c) => c.filter((_, index) => index !== i))}>
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Qué hacer (ej: Mostrá el collar a la cámara)" value={step.title} onChange={(e) => setStep(i, { title: e.target.value })} maxLength={120} required />
            <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Ayuda corta (ej: Dura 5 segundos)" value={step.instruction} onChange={(e) => setStep(i, { instruction: e.target.value })} maxLength={400} />
            <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Link del video de ejemplo en Drive (opcional)" value={step.example} onChange={(e) => setStep(i, { example: e.target.value })} />
          </div>
        ))}
        {steps.length < 20 && (
          <button type="button" className={adminUi.secondaryBtn} onClick={() => setSteps((c) => [...c, emptyStep()])}>
            <Plus className="h-4 w-4" />
            Agregar corte
          </button>
        )}
      </div>

      <div>
        <p className={adminUi.label}>Para quién</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {sellers.filter((s) => s.active).map((seller) => (
            <label key={seller.id} className="flex items-center gap-2 text-sm text-petroleo">
              <input type="checkbox" checked={chosen.includes(seller.id)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, seller.id] : c.filter((id) => id !== seller.id)))} />
              {seller.name}
            </label>
          ))}
          {sellers.every((s) => !s.active) && <span className="text-sm text-neutral-500">Primero invitá a un vendedor.</span>}
        </div>
      </div>

      {error && <p className={adminUi.alertError}>{error}</p>}
      <button type="submit" disabled={busy} className={adminUi.primaryBtn}>Crear pedido</button>
    </form>
  );
}

function Assignment({ request, item, reload }: {
  request: AdminContentRequest;
  item: AdminContentRequest["assignments"][number];
  reload: () => void;
}) {
  const [repeating, setRepeating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [finalLink, setFinalLink] = useState("");
  const [caption, setCaption] = useState(
    item.final_caption ||
      `Mirá lo que hacemos en SOSme 💜 Usá mi cupón ${item.seller_coupon} en sosme.com.ar`,
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function setStatus(status: SellerRequestStatus, withNote?: string) {
    setError(null);
    try {
      await call(`/api/admin/seller-requests/${item.id}`, "PATCH", {
        status,
        note: withNote,
        finalLink: status === "ready" ? finalLink : undefined,
        caption: status === "ready" ? caption : undefined,
      });
      setRepeating(false);
      setApproving(false);
      setNote("");
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  const canReview = item.uploads.length > 0 && item.status !== "published";
  return (
    <div className="space-y-2 rounded-2xl border border-petroleo/10 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-petroleo">{item.seller_name}</p>
        <span className={cn("rounded-full px-3 py-1 text-xs font-medium", STATUS_TONE[item.status])}>{STATUS_LABEL[item.status]}</span>
      </div>
      {item.status === "redo" && item.note && <p className="text-sm text-neutral-600">Le pediste: {item.note}</p>}
      {item.uploads.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {request.steps.map((step) => {
            const upload = item.uploads.find((u) => u.step_id === step.id);
            if (!upload) return <span key={step.id} className="rounded-xl border border-dashed border-petroleo/20 px-3 py-2 text-xs text-neutral-500">Corte {step.position}: sin subir</span>;
            return (
              <a key={step.id} href={`https://drive.google.com/file/d/${upload.drive_file_id}/view`} target="_blank" rel="noopener noreferrer" className="block w-28 overflow-hidden rounded-xl border border-petroleo/10 text-xs text-petroleo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={driveImageUrl(upload.drive_file_id, 300)} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-20 w-full bg-celeste object-cover" />
                <span className="block px-2 py-1">Corte {step.position}</span>
              </a>
            );
          })}
        </div>
      )}
      {canReview && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={adminUi.primaryBtn} onClick={() => { setApproving((v) => !v); setRepeating(false); }}>
            <Check className="h-4 w-4" />
            {item.status === "ready" ? "Cambiar pieza lista" : "Está bien: cargar la pieza lista"}
          </button>
          <button type="button" className={adminUi.secondaryBtn} onClick={() => { setRepeating((v) => !v); setApproving(false); }}>Pedir repetir</button>
        </div>
      )}
      {approving && (
        <div className="space-y-2">
          <p className="text-sm text-neutral-600">
            Subí la pieza ya editada a Drive (compartida con el link) y pegá acá su link. {item.seller_name} la va a poder ver, compartir y descargar.
          </p>
          <input className={cn(adminUi.inputPlain, "w-full")} placeholder="Link de Drive de la pieza lista" value={finalLink} onChange={(e) => setFinalLink(e.target.value)} />
          <textarea className={cn(adminUi.inputPlain, "w-full")} rows={3} placeholder="Texto de la publicación" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={2000} />
          <button type="button" className={adminUi.primaryBtn} onClick={() => void setStatus("ready")}>Dejarla lista para compartir</button>
        </div>
      )}
      {repeating && (
        <div className="space-y-2">
          <textarea className={cn(adminUi.inputPlain, "w-full")} rows={2} placeholder="Qué tiene que repetir, con palabras simples (ej: Hacelo con más luz)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          <button type="button" className={adminUi.primaryBtn} onClick={() => void setStatus("redo", note)}>Mandar pedido de repetir</button>
        </div>
      )}
      {error && <p className={adminUi.alertError}>{error}</p>}
    </div>
  );
}

type PlanOverview = {
  items: { id: string; day: string; title: string; month: string; piece_id: string | null; done: number }[];
  sellers: number;
};

const PLAN_EXAMPLE = `{
  "mes": "2027-01",
  "compartir": [
    { "clave": "ene-03-perro", "fecha": "2027-01-03", "titulo": "Qué hacer si encontrás un perro", "pieza": "id-de-la-pieza-de-CM", "texto": "Mirá esto 💜 Usá mi cupón {cupon} en sosme.com.ar" }
  ],
  "grabar": [
    { "clave": "ene-grabar-collar", "entrega": "2026-12-20", "titulo": "Mostrá el collar", "intro": "Videos cortitos.", "pasos": [ { "titulo": "Mostrá el collar a la cámara", "ayuda": "Dura 5 segundos" } ] }
  ]
}`;

function PlanTab() {
  const [overview, setOverview] = useState<PlanOverview | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ shares: number; records: number; warnings: string[] } | null>(null);

  const load = useCallback(async () => {
    try {
      setOverview(await call<PlanOverview>("/api/admin/seller-plan", "GET"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await call("/api/admin/seller-plan", "POST", JSON.parse(text)));
      setText("");
      void load();
    } catch (err) {
      setError(err instanceof SyntaxError ? "Eso no es un JSON válido" : err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className={cn(adminUi.card, "space-y-3")}>
        <p className={adminUi.sectionTitle}>Cargar el plan del mes</p>
        <p className={adminUi.cardSubtitle}>
          Es independiente de CM, aunque reutiliza sus placas. Normalmente llega solo desde la Mac (<code>npm run vendedores</code>); acá podés pegarlo a mano. Volver a cargarlo actualiza lo que ya está.
        </p>
        <textarea className={cn(adminUi.inputPlain, "w-full font-mono text-xs")} rows={8} placeholder={PLAN_EXAMPLE} value={text} onChange={(e) => setText(e.target.value)} required />
        {error && <p className={adminUi.alertError}>{error}</p>}
        {result && (
          <div className="space-y-2">
            <p className={adminUi.alertSuccess}>Listo: {result.shares} para compartir y {result.records} para grabar.</p>
            {result.warnings.map((warning) => <p key={warning} className={adminUi.alertWarning}>{warning}</p>)}
          </div>
        )}
        <button type="submit" disabled={busy} className={adminUi.primaryBtn}>Cargar plan</button>
      </form>

      {!overview ? (
        <AdminLoading label="Cargando plan..." />
      ) : overview.items.length === 0 ? (
        <AdminEmptyState>Todavía no cargaste ningún plan.</AdminEmptyState>
      ) : (
        <div className={cn(adminUi.card, "space-y-2")}>
          <p className={adminUi.sectionTitle}>Para compartir ({overview.sellers} vendedores activos)</p>
          {overview.items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-petroleo/10 pt-2 text-sm">
              <span className="text-petroleo"><strong>{item.day.split("-").reverse().join("/")}</strong> · {item.title}</span>
              <span className="text-neutral-500">{item.done} de {overview.sellers} lo compartieron</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSellersPanel() {
  const [tab, setTab] = useState<"sellers" | "requests" | "plan">("sellers");
  const [sellers, setSellers] = useState<SellerItem[] | null>(null);
  const [requests, setRequests] = useState<AdminContentRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        call<{ sellers: SellerItem[] }>("/api/admin/sellers", "GET"),
        call<{ requests: AdminContentRequest[] }>("/api/admin/content-requests", "GET"),
      ]);
      setSellers(s.sellers);
      setRequests(r.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  if (error) return <p className={adminUi.alertError}>{error}</p>;
  if (!sellers || !requests) return <AdminLoading label="Cargando vendedores..." />;

  return (
    <div className="space-y-4">
      <div className={adminUi.subTabGroup}>
        <button type="button" className={tab === "sellers" ? adminUi.subTabActive : adminUi.subTabInactive} onClick={() => setTab("sellers")}>Vendedores</button>
        <button type="button" className={tab === "plan" ? adminUi.subTabActive : adminUi.subTabInactive} onClick={() => setTab("plan")}>Plan del mes</button>
        <button type="button" className={tab === "requests" ? adminUi.subTabActive : adminUi.subTabInactive} onClick={() => setTab("requests")}>
          Pedidos de contenido
          {requests.some((r) => r.assignments.some((a) => a.status === "uploaded")) && " ●"}
        </button>
      </div>

      {tab === "plan" ? (
        <PlanTab />
      ) : tab === "sellers" ? (
        <SellersTab sellers={sellers} reload={() => void load()} />
      ) : (
        <div className="space-y-4">
          <NewRequestForm sellers={sellers} onCreated={() => void load()} />
          {requests.length === 0 ? (
            <AdminEmptyState>Todavía no hay pedidos.</AdminEmptyState>
          ) : (
            requests.map((request) => (
              <div key={request.id} className={cn(adminUi.card, "space-y-3")}>
                <div>
                  <p className="text-lg font-medium text-petroleo">{request.title}</p>
                  <p className={adminUi.cardSubtitle}>
                    {request.kind === "video" ? "Videos" : "Fotos"} · {request.steps.length} {request.steps.length === 1 ? "corte" : "cortes"}
                    {request.suggested_date && ` · sugerido ${request.suggested_date.split("-").reverse().join("/")}`}
                  </p>
                </div>
                {request.assignments.map((item) => (
                  <Assignment key={item.id} request={request} item={item} reload={() => void load()} />
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
