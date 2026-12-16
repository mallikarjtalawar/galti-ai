"use client";

import { useState } from "react";
import { TONES, type ContextPreset, type Tone } from "@/lib/schema";
import { CopyButton } from "./ResultView";

const LABELS: Record<Tone, { label: string; hint: string }> = {
  casual: { label: "Casual", hint: "Teammate" },
  polite: { label: "Polite", hint: "Senior" },
  formal: { label: "Formal", hint: "Official" },
  polish: { label: "Polish", hint: "Send-ready" },
};

/** Rewrites the corrected text in a different tone. Results are cached per tone. */
export function ToneSwitch({ text, context = "general" }: { text: string; context?: ContextPreset }) {
  const [active, setActive] = useState<Tone | null>(null);
  const [results, setResults] = useState<Partial<Record<Tone, string>>>({});
  const [loading, setLoading] = useState<Tone | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(tone: Tone) {
    if (loading) return;
    setActive(tone);
    setError(null);
    if (results[tone]) return;
    setLoading(tone);
    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, tone, context }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not rewrite.");
      setResults((r) => ({ ...r, [tone]: data.rewritten }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not rewrite.");
    } finally {
      setLoading(null);
    }
  }

  const index = active ? TONES.indexOf(active) : -1;
  const shown = active ? results[active] : undefined;

  return (
    <section className="panel p-5">
      <p className="font-semibold">Say it in a different tone</p>
      <p className="text-sm text-muted">Same message, written for whoever you&apos;re sending it to.</p>

      <div className="relative mt-4 grid grid-cols-4 rounded-2xl bg-sunken p-1">
        {index >= 0 && (
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/4)] rounded-xl bg-raised shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(${index * 100}%)` }}
          />
        )}
        {TONES.map((t) => (
          <button
            key={t}
            onClick={() => pick(t)}
            aria-pressed={active === t}
            className="relative rounded-xl px-2 py-2 text-center"
          >
            <span className={`block text-sm font-semibold ${active === t ? "text-ink" : "text-muted"}`}>
              {LABELS[t].label}
            </span>
            <span className="block text-xs text-muted">{LABELS[t].hint}</span>
          </button>
        ))}
      </div>

      {active && (
        <div className="mt-4 min-h-16" aria-live="polite">
          {loading === active ? (
            <div className="space-y-2">
              <div className="loading-line h-4 w-11/12 rounded-full" />
              <div className="loading-line h-4 w-8/12 rounded-full" />
            </div>
          ) : error ? (
            <p className="text-sm text-pen">{error}</p>
          ) : shown ? (
            <div key={active} className="rise">
              <p className="whitespace-pre-wrap text-[16px] leading-relaxed">{shown}</p>
              <div className="mt-2 -ml-3">
                <CopyButton text={shown} />
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
