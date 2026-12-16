"use client";

import { useState } from "react";
import Link from "next/link";
import { Intro } from "@/components/Intro";
import { TodaysWordsCard } from "@/components/TodaysWords";
import { CopyButton, ResultView } from "@/components/ResultView";
import { ToneSwitch } from "@/components/ToneSwitch";
import { ContextPills } from "@/components/ContextPills";
import { saveCheck } from "@/lib/db";
import { MAX_CHARS, type CheckResult, type ContextPreset, type Mode } from "@/lib/schema";

const EXAMPLES: Record<Mode, { label: string; text: string }[]> = {
  english: [
    { label: "Slack message", text: "Kindly do the needful and revert back by EOD." },
    { label: "Email to your manager", text: "I am having one doubt regarding the new feature, can we discuss tomorrow?" },
    { label: "Client update", text: "Yesterday I have completed the task and pushed the code in main branch." },
  ],
  hinglish: [
    { label: "Standup update", text: "kal tak ho jayega, thoda delay hua because of testing" },
    { label: "Message to your manager", text: "sir mujhe thoda time chahiye, abhi build fail ho raha hai" },
    { label: "Meeting running late", text: "meeting thodi der se start karte hain, client abhi join nahi hua" },
  ],
};

const MODES: Record<Mode, { label: string; placeholder: string; button: string; busy: string }> = {
  english: {
    label: "English",
    placeholder: "Write or paste your message here…",
    button: "Check my English",
    busy: "Checking…",
  },
  hinglish: {
    label: "Hinglish",
    placeholder: "Type the way you think, e.g. kal tak ho jayega…",
    button: "Turn into English",
    busy: "Translating…",
  },
};

export default function FixPage() {
  const [mode, setMode] = useState<Mode>("english");
  const [context, setContext] = useState<ContextPreset>("general");
  const [text, setText] = useState(() => {
    if (typeof window === "undefined") return "";
    const q = new URLSearchParams(window.location.search);
    return [q.get("title"), q.get("text"), q.get("url")]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join("\n")
      .slice(0, MAX_CHARS);
  });
  const [loading, setLoading] = useState<"check" | "polish" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(CheckResult & { input: string; mode: Mode }) | null>(null);
  const [polished, setPolished] = useState<string | null>(null);
  const [savedCheckId, setSavedCheckId] = useState<number | null>(null);

  async function check() {
    const input = text.trim();
    if (!input || loading) return;
    setLoading("check");
    setError(null);
    setPolished(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, mode, context }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult({ ...data, input, mode });
      setSavedCheckId(null);
      // On phones, bring the result into view.
      if (window.matchMedia("(max-width: 1023px)").matches) {
        setTimeout(() => {
          document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
      try {
        setSavedCheckId(await saveCheck(input, { ...data, source: mode === "hinglish" ? "hinglish" : "write" }));
      } catch (e) {
        console.error("Could not save to history", e);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(null);
    }
  }

  async function polishDirect() {
    const input = text.trim();
    if (!input || loading) return;
    setLoading("polish");
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, tone: "polish", context }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not polish.");
      setPolished(data.rewritten);
      if (window.matchMedia("(max-width: 1023px)").matches) {
        setTimeout(() => {
          document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not polish.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      {/* Left: write */}
      <div className="lg:sticky lg:top-10 lg:self-start">
        <Intro />
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight lg:text-4xl">
          Write it your way.
          <br />
          We&apos;ll mark the galtis.
        </h1>
        <p className="mt-2 max-w-md text-[15px] text-muted lg:text-base">
          {mode === "english"
            ? "Every correction comes with a one-line reason, so you don't repeat it."
            : "Type in Hinglish and get natural English, phrase by phrase."}
        </p>

        <div role="tablist" aria-label="Input language" className="relative mt-5 inline-grid grid-cols-2 rounded-full bg-sunken p-1">
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-raised shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(${mode === "english" ? 0 : 100}%)` }}
          />
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`relative rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${
                mode === m ? "text-ink" : "text-muted"
              }`}
            >
              {MODES[m].label}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <ContextPills value={context} onChange={setContext} disabled={Boolean(loading)} />
        </div>

        <div className="mt-4 rounded-3xl border border-line bg-surface shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-ballpoint/60 focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ballpoint)_18%,transparent)]">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) check();
            }}
            placeholder={MODES[mode].placeholder}
            rows={6}
            className="block min-h-44 w-full resize-none rounded-t-3xl bg-transparent px-5 pt-4 text-[17px] leading-relaxed outline-none placeholder:text-muted/60 lg:min-h-60 lg:text-lg"
            aria-label="Your text"
          />
          <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-2">
            <span className="text-xs tabular-nums text-muted">
              {text.length} / {MAX_CHARS}
              <span className="hidden lg:inline"> · Ctrl/⌘ + Enter</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {text && (
                <button
                  onClick={() => {
                    setText("");
                    setResult(null);
                    setPolished(null);
                    setError(null);
                  }}
                  className="btn text-muted hover:text-ink"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={polishDirect}
                disabled={!text.trim() || Boolean(loading)}
                className="btn bg-sunken text-ink hover:bg-line/60 disabled:opacity-50"
              >
                {loading === "polish" && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />
                )}
                {loading === "polish" ? "Polishing…" : "Polish"}
              </button>
              <button onClick={check} disabled={!text.trim() || Boolean(loading)} className="btn-pen">
                {loading === "check" && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {loading === "check" ? MODES[mode].busy : MODES[mode].button}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <TodaysWordsCard />
        </div>

        {!text && (
          <div className="mt-5">
            <p className="label">Or try one of these</p>
            <div className="mt-2 flex flex-col gap-2">
              {EXAMPLES[mode].map((ex, i) => (
                <button
                  key={ex.text}
                  onClick={() => setText(ex.text)}
                  className="rise rounded-2xl border border-dashed border-line px-4 py-3 text-left transition-colors hover:border-ink/40 hover:bg-surface"
                  style={{ "--d": `${i * 0.05}s` } as React.CSSProperties}
                >
                  <span className="block text-xs font-semibold text-muted">{ex.label}</span>
                  <span className="mt-0.5 block text-[15px] text-ink/80">{ex.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: result */}
      <div id="result" className="scroll-mt-20 space-y-4 lg:pt-2">
        {error && (
          <p role="alert" className="shake rounded-2xl border border-pen/30 bg-pen-soft p-4 text-[15px] text-pen">
            {error}
          </p>
        )}

        {loading && !result && !polished && (
          <div className="panel space-y-3 p-6" aria-hidden>
            <div className="loading-line h-5 w-10/12 rounded-full" />
            <div className="loading-line h-5 w-9/12 rounded-full" />
            <div className="loading-line h-5 w-6/12 rounded-full" />
          </div>
        )}

        {polished ? (
          <div className={`space-y-4 ${loading ? "opacity-50" : ""} transition-opacity`}>
            <section className="panel rise p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="label">Polished message</p>
                <button
                  type="button"
                  onClick={check}
                  disabled={Boolean(loading)}
                  className="text-xs font-semibold text-pen hover:underline"
                >
                  Also check galtis
                </button>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-[17px] leading-relaxed">{polished}</p>
              <div className="mt-3 -ml-3">
                <CopyButton text={polished} />
              </div>
            </section>
          </div>
        ) : result ? (
          <div key={result.input + result.corrected} className={`space-y-4 ${loading ? "opacity-50" : ""} transition-opacity`}>
            {result.changes.length > 0 && (
              <div className="rise flex items-center gap-3 rounded-3xl border border-line bg-surface px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ok-soft font-hand text-2xl font-bold text-ok">
                  ✓
                </span>
                <p className="flex-1 text-[15px]">
                  <span className="font-semibold">
                    {result.changes.length} new galti{result.changes.length === 1 ? "" : "s"} saved
                  </span>
                  <span className="text-muted"> to your practice</span>
                </p>
                <Link
                  href={savedCheckId ? `/practice?check=${savedCheckId}` : "/practice"}
                  className="btn-ink shrink-0 px-4"
                >
                  Practise now
                </Link>
              </div>
            )}
            <ResultView {...result} hideDiff={result.mode === "hinglish"} />
            <ToneSwitch key={`${result.corrected}-${context}`} text={result.corrected} context={context} />
          </div>
        ) : (
          !loading && (
            <div className="hidden rounded-3xl border border-dashed border-line bg-surface/40 p-7 lg:block">
              <p className="label">Preview</p>
              <p className="mt-3 font-hand text-3xl font-bold text-pen/85">
                {mode === "hinglish" ? (
                  <>
                    <span className="strike" style={{ animation: "none" }}>
                      kal tak ho jayega
                    </span>{" "}
                    by tomorrow
                  </>
                ) : (
                  <>
                    <span className="strike" style={{ animation: "none" }}>
                      revert back
                    </span>{" "}
                    reply
                  </>
                )}
              </p>
              <p className="mt-2 text-sm text-muted">
                {mode === "hinglish"
                  ? "Type the way you think. Galti turns it into natural English phrase by phrase."
                  : "Every correction comes with a simple one-line reason and is saved to your practice."}
              </p>

              <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 rounded-full bg-pen-soft px-2 py-0.5 text-xs font-semibold text-pen">
                    {mode === "hinglish" ? "Translate" : "Check"}
                  </span>
                  <p className="text-muted">Marks exact galtis with reasons and builds your personal quiz.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink">
                    Polish
                  </span>
                  <p className="text-muted">Turns rough notes into clean, send-ready paragraphs in one click.</p>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
