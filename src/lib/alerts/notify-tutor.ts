import {
  buildAlertMessage,
  buildPushNotification,
  getDashboardLogUrl,
  type AlertPayload,
} from "@/lib/alerts/send-alert";
import {
  deletePushSubscription,
  listPushSubscriptionsByUser,
} from "@/lib/db/queries";
import { listAlertRecipientUserIds } from "@/lib/db/queries-profile-shares";
import { sendWebPushToUser } from "@/lib/push/send-web-push";

export type NotifyTutorParams = {
  profileId: string;
  type: AlertPayload["type"];
  beneficiaryName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  scannedAt: string;
  scanLogId: string;
  latitude?: number | null;
  longitude?: number | null;
  locationApproximate?: boolean;
  locationAccuracyM?: number | null;
  scannerNote?: string | null;
};

export async function notifyTutor(params: NotifyTutorParams): Promise<void> {
  const { message: _message, dashboardUrl, mapsUrl: _mapsUrl } = buildAlertMessage({
    type: params.type,
    beneficiaryName: params.beneficiaryName,
    scanLogId: params.scanLogId,
    latitude: params.latitude,
    longitude: params.longitude,
    locationApproximate: params.locationApproximate,
    scannerNote: params.scannerNote,
  });

  const push = buildPushNotification({
    type: params.type,
    beneficiaryName: params.beneficiaryName,
    scannerNote: params.scannerNote,
    hasLocation: params.latitude != null && params.longitude != null,
    locationApproximate: params.locationApproximate,
    locationAccuracyM: params.locationAccuracyM,
  });

  let recipientIds: string[] = [];
  try {
    recipientIds = await listAlertRecipientUserIds(params.profileId);
  } catch (error) {
    console.error("[notify-tutor] Failed to list alert recipients", error);
    return;
  }

  await pushToUsers([...new Set(recipientIds)], {
    title: push.title,
    body: push.body,
    url: dashboardUrl,
    alertType: params.type,
    scanLogId: params.scanLogId,
  });
}

/** Avisa al resto de la familia que alguien ya contestó, para que no respondan dos. */
export async function notifyOtherTutors(params: {
  profileId: string;
  senderUserId: string;
  senderName: string | null;
  beneficiaryName: string;
  scanLogId: string;
  preview: string;
}): Promise<void> {
  const recipientIds = await listAlertRecipientUserIds(params.profileId);
  const body = params.preview.length > 90 ? `${params.preview.slice(0, 87)}…` : params.preview;

  await pushToUsers(
    [...new Set(recipientIds)].filter((id) => id !== params.senderUserId),
    {
      title: `${params.senderName ?? "Un co-tutor"} ya respondió — ${params.beneficiaryName}`,
      body,
      url: getDashboardLogUrl(params.scanLogId),
      alertType: "message",
      scanLogId: params.scanLogId,
    },
  );
}

async function pushToUsers(
  userIds: string[],
  payload: Parameters<typeof sendWebPushToUser>[1] & { scanLogId: string },
): Promise<void> {
  await Promise.all(
    userIds.map(async (userId) => {
      try {
        const subscriptions = await listPushSubscriptionsByUser(userId);
        if (subscriptions.length === 0) {
          console.warn("[notify-tutor] No push subscriptions for user", userId);
          return;
        }

        const pushResult = await sendWebPushToUser(subscriptions, payload, (endpoint) =>
          deletePushSubscription(userId, endpoint),
        );

        if (pushResult.sent === 0) {
          console.error("[notify-tutor] Push delivery failed", {
            userId,
            scanLogId: payload.scanLogId,
            ...pushResult,
          });
        }
      } catch (error) {
        console.error("[notify-tutor] Push error for user", userId, error);
      }
    }),
  );
}
