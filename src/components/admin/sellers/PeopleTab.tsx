"use client";

import { useState } from "react";
import { Check, Copy, Link2, MessageCircle, Pause, Play, Plus, Users } from "lucide-react";
import { AdminEmptyState } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { call, errorText, type Person } from "@/components/admin/sellers/api";
import { cn } from "@/lib/utils/cn";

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
        <button type="button" className={adminUi.secondaryBtn} onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copiado" : "Copiar link"}
        </button>
        <a className={adminUi.primaryBtn} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="h-4 w-4" />
          Mandar por WhatsApp
        </a>
      </div>
    </div>
  );
}

export function PeopleTab({ people, reload }: { people: Person[]; reload: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [team, setTeam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await call<{ seller: Person; link: string }>("/api/admin/sellers", "POST", { name, team });
      if (!team) setLinks((current) => ({ ...current, [data.seller.id]: data.link }));
      setName("");
      await reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, body: object) {
    setError(null);
    try {
      const data = await call<{ link: string | null }>(`/api/admin/sellers/${id}`, "PATCH", body);
      if (data.link) setLinks((current) => ({ ...current, [id]: data.link! }));
      await reload();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const card = (person: Person) => (
    <div key={person.id} className={cn(adminUi.card, "space-y-3", !person.active && "opacity-70")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg font-medium text-petroleo">
            {person.name} {!person.active && <span className="text-sm font-normal text-neutral-500">· pausado</span>}
          </p>
          <p className="text-sm text-neutral-600">
            {person.pending} para grabar · {person.waiting} en proceso · {person.published} publicados
          </p>
          {!person.team && (
            <p className="text-xs text-neutral-500">
              {person.last_seen_at ? `Entró por última vez el ${new Date(person.last_seen_at).toLocaleDateString("es-AR")}` : "Todavía no entró"}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {!person.team && (
            <button type="button" className={adminUi.editBtn} onClick={() => void patch(person.id, { newLink: true })}>
              <Link2 className="h-3.5 w-3.5" />
              Link nuevo
            </button>
          )}
          <button type="button" className={adminUi.editBtn} onClick={() => void patch(person.id, { team: !person.team })}>
            <Users className="h-3.5 w-3.5" />
            {person.team ? "Pasar a vendedores" : "Es del equipo"}
          </button>
          <button type="button" className={adminUi.editBtn} onClick={() => void patch(person.id, { active: !person.active })}>
            {person.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {person.active ? "Pausar" : "Reactivar"}
          </button>
        </div>
      </div>
      {links[person.id] && <LinkBox name={person.name} link={links[person.id]!} />}
    </div>
  );

  const founders = people.filter((p) => p.team);
  const sellers = people.filter((p) => !p.team);

  return (
    <div className="space-y-4">
      <form onSubmit={create} className={cn(adminUi.card, "space-y-3")}>
        <p className={adminUi.sectionTitle}>Sumar a alguien</p>
        <div className="flex flex-wrap gap-3">
          <input className={cn(adminUi.inputPlain, "min-w-[12rem] flex-1")} placeholder="Nombre (ej: Cata)" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          <select className={adminUi.inputPlain} value={team ? "team" : "seller"} onChange={(e) => setTeam(e.target.value === "team")} aria-label="Tipo">
            <option value="seller">Vendedor (entra con su link)</option>
            <option value="team">Equipo (graba desde acá)</option>
          </select>
          <button type="submit" disabled={busy} className={adminUi.primaryBtn}>
            <Plus className="h-4 w-4" />
            Sumar
          </button>
        </div>
        {error && <p className={adminUi.alertError}>{error}</p>}
      </form>

      <p className={adminUi.sectionTitle}>Equipo</p>
      {founders.length === 0 ? <AdminEmptyState>Todavía no marcaste a nadie como equipo.</AdminEmptyState> : founders.map(card)}
      <p className={adminUi.sectionTitle}>Vendedores</p>
      {sellers.length === 0 ? <AdminEmptyState>Todavía no invitaste a nadie.</AdminEmptyState> : sellers.map(card)}
    </div>
  );
}
