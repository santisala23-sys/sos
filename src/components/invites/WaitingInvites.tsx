"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";

type WaitingInvite = {
  token: string;
  profileName: string;
  ownerName: string;
};

/** Aviso en el panel de las invitaciones a ser tutor que falta aceptar. */
export function WaitingInvites() {
  const [invites, setInvites] = useState<WaitingInvite[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/profile-share-invites/mine")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setInvites(data.invites ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (invites.length === 0) return null;

  return (
    <section aria-label="Invitaciones para aceptar" className="space-y-3">
      {invites.map((invite) => (
        <div
          key={invite.token}
          className="rounded-2xl border-2 border-violet-300 bg-violet-50 p-5 shadow-lg shadow-violet-500/10 sm:flex sm:items-center sm:justify-between sm:gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <UserPlus className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-black text-violet-950">Tenés una invitación pendiente</p>
              <p className="mt-0.5 text-sm text-violet-900">
                <strong>{invite.ownerName}</strong> te invitó a ser tutor de{" "}
                <strong>{invite.profileName}</strong>. Falta que la aceptes.
              </p>
            </div>
          </div>
          <Link
            href={`/compartir/${invite.token}`}
            className="mt-4 flex shrink-0 items-center justify-center rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-violet-700 sm:mt-0"
          >
            Ver y aceptar
          </Link>
        </div>
      ))}
    </section>
  );
}
