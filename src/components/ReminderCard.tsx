"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "./Icons";

interface PushConfig {
  enabled: boolean;
  publicKey: string | null;
  configured: boolean;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function ReminderCard() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [config, setConfig] = useState<PushConfig | null>(null);
  const [subscriptionJson, setSubscriptionJson] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ok =
      "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability is only known after mount
    setSupported(ok);
    if (!ok) return;

    fetch("/api/push/config")
      .then((r) => r.json())
      .then((d: PushConfig) => setConfig(d))
      .catch(() => {});

    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (sub) setSubscriptionJson(JSON.stringify(sub.toJSON()));
      })
      .catch(() => {});
  }, []);

  async function enable() {
    if (!config?.publicKey || busy) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        throw new Error("Notification permission was blocked. Enable it in browser settings.");
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey),
        }));
      const json = JSON.stringify(sub.toJSON());
      setSubscriptionJson(json);
      setStatus("Subscribed! Send a test notification or copy the subscription to your env.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not enable reminder.";
      if (msg.toLowerCase().includes("push service error")) {
        setError(
          "Push service unavailable in this browser. If you're on Brave, enable 'Use Google services for push messaging' in Privacy settings; avoid Incognito; or test in normal Chrome / on your phone via HTTPS.",
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    if (!subscriptionJson || testing) return;
    setTesting(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: JSON.parse(subscriptionJson) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Test failed.");
      setStatus("Test notification sent! Check your notifications.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Test failed.");
    } finally {
      setTesting(false);
    }
  }

  async function copySub() {
    if (!subscriptionJson) return;
    await navigator.clipboard.writeText(subscriptionJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (supported === null) return null;

  if (!supported) {
    return (
      <section className="panel p-5">
        <p className="font-semibold">Daily 1:45 PM reminder</p>
        <p className="mt-1 text-sm text-muted">
          On iPhone, add Galti to your Home Screen first (Share → Add to Home Screen) to enable push notifications.
        </p>
      </section>
    );
  }

  if (!config) return null;

  return (
    <section className="panel p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Daily 1:45 PM reminder</p>
          <p className="text-sm text-muted">
            Get one lock-screen nudge every day at 1:45 PM IST with today&apos;s HR question.
          </p>
        </div>
        {config.enabled && !subscriptionJson && (
          <button type="button" onClick={enable} disabled={busy} className="btn-pen">
            {busy ? "Enabling…" : "Enable reminder"}
          </button>
        )}
      </div>

      {!config.enabled && (
        <p className="mt-3 rounded-2xl bg-sunken px-4 py-3 text-sm text-muted">
          Server setup needed: run <code className="font-mono text-ink">npx web-push generate-vapid-keys</code> and
          add <code className="font-mono text-ink">VAPID_PUBLIC_KEY</code> &amp;{" "}
          <code className="font-mono text-ink">VAPID_PRIVATE_KEY</code> to your environment variables.
        </p>
      )}

      {subscriptionJson && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={sendTest} disabled={testing} className="btn-ink">
            {testing ? "Sending…" : "Send test notification"}
          </button>
          <button
            type="button"
            onClick={copySub}
            className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-line"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied PUSH_SUBSCRIPTION" : "Copy PUSH_SUBSCRIPTION"}
          </button>
          {!config.configured && (
            <span className="text-xs text-muted">Paste this into your server&apos;s PUSH_SUBSCRIPTION env var.</span>
          )}
        </div>
      )}

      {status && <p className="mt-3 text-sm text-ok">{status}</p>}
      {error && <p className="mt-3 text-sm text-pen">{error}</p>}
    </section>
  );
}
