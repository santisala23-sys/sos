"use client";

import { BellRing, CheckCircle2 } from "lucide-react";
import {
  PushNotificationPanel,
  usePushNotifications,
} from "@/components/dashboard/PushNotificationSetup";
import { Button } from "@/components/ui/Button";

type AcceptedInviteProps = {
  profileName: string;
  receivesAlerts: boolean;
  onContinue: () => void;
};

/** Último paso del invitado: activar las notificaciones en su dispositivo. */
export function AcceptedInvite({ profileName, receivesAlerts, onContinue }: AcceptedInviteProps) {
  const push = usePushNotifications();
  const active = push.subscribed || push.devices.some((device) => device.isCurrent);

  return (
    <main className="mx-auto w-full flex max-w-md flex-col gap-5 px-4 py-10 sm:py-16">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-black text-neutral-900">¡Listo!</h1>
        <p className="mt-2 text-neutral-600">
          Ya sos tutor de <strong>{profileName}</strong>.
        </p>
      </div>

      {receivesAlerts && (
        <>
          <p className="text-center text-sm text-neutral-700">
            {active
              ? "Las notificaciones ya están activas en este dispositivo."
              : "Falta un paso: activá las notificaciones. Sin eso no te van a llegar las alertas."}
          </p>
          {active ? (
            <BellRing className="mx-auto h-8 w-8 text-violet-600" aria-hidden />
          ) : (
            <PushNotificationPanel push={push} />
          )}
        </>
      )}

      <Button type="button" size="lg" variant={active || !receivesAlerts ? "primary" : "secondary"} onClick={onContinue}>
        Ir a mi panel
      </Button>
    </main>
  );
}
