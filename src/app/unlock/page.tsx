"use client";

import { useState } from "react";

export default function UnlockPage() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not unlock.");
      // Only follow same-site paths, never a full URL from the query string.
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock.");
      setShakeKey((k) => k + 1);
      setPasscode("");
      setBusy(false);
    }
  }

  return (
    // Covers the app shell (nav) while locked.
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg px-5">
      <form key={shakeKey} onSubmit={unlock} className={`panel w-full max-w-sm p-7 ${error ? "shake" : "rise"}`}>
        <p className="flex items-baseline gap-0.5">
          <span className="text-2xl font-bold tracking-tight">galti</span>
          <span className="font-hand text-3xl font-bold leading-none text-pen">✓</span>
        </p>
        <p className="mt-4 text-lg font-semibold">Enter the passcode</p>
        <p className="text-sm text-muted">This device stays unlocked for 30 days.</p>

        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          aria-label="Passcode"
          aria-invalid={!!error}
          className="mt-5 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-lg tracking-widest outline-none transition-[border-color,box-shadow] focus:border-ballpoint/60 focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ballpoint)_18%,transparent)]"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-pen">
            {error}
          </p>
        )}
        <button type="submit" disabled={!passcode || busy} className="btn-pen mt-5 w-full py-3 text-base">
          {busy ? "Unlocking…" : "Unlock"}
        </button>
      </form>
    </div>
  );
}
