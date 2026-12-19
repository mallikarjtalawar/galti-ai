import "server-only";
import { sendNotification, setVapidDetails, type PushSubscription } from "web-push";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

export function getVapidConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  return {
    enabled: Boolean(publicKey && privateKey),
    publicKey,
    privateKey,
  };
}

export function parseSubscriptions(raw = process.env.PUSH_SUBSCRIPTION): PushSubscription[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    return list.filter((s): s is PushSubscription => Boolean(s?.endpoint && s?.keys?.p256dh && s?.keys?.auth));
  } catch {
    return [];
  }
}

export async function sendPush(subscription: PushSubscription, payload: PushPayload) {
  const { enabled, publicKey, privateKey } = getVapidConfig();
  if (!enabled) throw new Error("VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not set.");
  setVapidDetails("mailto:reminders@galti.app", publicKey, privateKey);
  await sendNotification(subscription, JSON.stringify(payload));
}
