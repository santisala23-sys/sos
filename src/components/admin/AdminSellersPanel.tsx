"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AdminEmptyState, AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { call, errorText, type Person, type Video } from "@/components/admin/sellers/api";
import { NewVideoForm } from "@/components/admin/sellers/NewVideoForm";
import { PeopleTab } from "@/components/admin/sellers/PeopleTab";
import { VideoCard } from "@/components/admin/sellers/VideoCard";
import type { AdminContentRequest, SellerRequestStatus } from "@/lib/db/queries-sellers";
import { cn } from "@/lib/utils/cn";

const COLUMNS: { key: string; label: string; statuses: SellerRequestStatus[] }[] = [
  { key: "record", label: "Por grabar", statuses: ["todo", "redo"] },
  { key: "review", label: "Para revisar", statuses: ["uploaded", "review"] },
  { key: "editing", label: "En edición", statuses: ["editing"] },
  { key: "ready", label: "Listos", statuses: ["ready"] },
  { key: "published", label: "Publicados", statuses: ["published"] },
];

function fetchPanel() {
  return Promise.all([
    call<{ sellers: Person[] }>("/api/admin/sellers", "GET"),
    call<{ requests: AdminContentRequest[] }>("/api/admin/content-requests", "GET"),
  ]);
}

export function AdminSellersPanel() {
  const [tab, setTab] = useState<"videos" | "people">("videos");
  const [data, setData] = useState<{ people: Person[]; videos: Video[] } | null>(null);
  const [column, setColumn] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback(([s, r]: Awaited<ReturnType<typeof fetchPanel>>) => {
    setData({
      people: s.sellers,
      videos: r.requests.flatMap((request) => request.assignments.map((item) => ({ request, item }))),
    });
  }, []);

  const load = useCallback(
    () => fetchPanel().then(apply).catch((err) => setError(errorText(err))),
    [apply],
  );

  useEffect(() => {
    fetchPanel().then(apply).catch((err) => setError(errorText(err)));
  }, [apply]);

  if (error) return <p className={adminUi.alertError}>{error}</p>;
  if (!data) return <AdminLoading label="Cargando videos..." />;

  const inColumn = (statuses: SellerRequestStatus[]) => data.videos.filter((v) => statuses.includes(v.item.status));
  // Sin elegir, abre en lo que está esperando algo: primero revisar, después grabar.
  const current =
    COLUMNS.find((c) => c.key === column) ??
    [COLUMNS[1]!, COLUMNS[0]!, COLUMNS[2]!, COLUMNS[3]!].find((c) => inColumn(c.statuses).length > 0) ??
    COLUMNS[0]!;
  const visible = inColumn(current.statuses);

  return (
    <div className="space-y-4">
      <div className={adminUi.subTabGroup}>
        <button type="button" className={tab === "videos" ? adminUi.subTabActive : adminUi.subTabInactive} onClick={() => setTab("videos")}>Videos</button>
        <button type="button" className={tab === "people" ? adminUi.subTabActive : adminUi.subTabInactive} onClick={() => setTab("people")}>Personas</button>
      </div>

      {tab === "people" ? (
        <PeopleTab people={data.people} reload={load} />
      ) : (
        <div className="space-y-4">
          {creating ? (
            <NewVideoForm
              people={data.people}
              onCancel={() => setCreating(false)}
              onCreated={async () => {
                await load();
                setCreating(false);
                setColumn("record");
              }}
            />
          ) : (
            <button type="button" className={adminUi.primaryBtn} onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              Nuevo video
            </button>
          )}

          <div className="flex flex-wrap gap-2" role="group" aria-label="Estado">
            {COLUMNS.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={c.key === current.key}
                className={c.key === current.key ? adminUi.subTabActive : cn(adminUi.subTabInactive, "border border-petroleo/15 bg-white")}
                onClick={() => setColumn(c.key)}
              >
                {c.label} ({inColumn(c.statuses).length})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <AdminEmptyState>No hay videos en «{current.label}».</AdminEmptyState>
          ) : (
            visible.map((video) => <VideoCard key={video.item.id} video={video} reload={load} />)
          )}
        </div>
      )}
    </div>
  );
}
