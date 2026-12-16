"use client";

import { useState } from "react";
import { CATEGORY_LABELS, type Change, type FillerCount } from "@/lib/schema";
import { PlayIcon } from "./Icons";

// Highlight clear fillers only ("so" and "like" are often used correctly).
const HIGHLIGHT = /\b(um+|uh+|hmm+|basically|actually|literally|you know|i mean|kind of|sort of)\b/gi;

export function SpeakResultView({
  transcript,
  fillers,
  fluent,
  feedback,
  followUp,
  onAnswerFollowUp,
  changes,
  tip,
  seconds,
}: {
  transcript: string;
  fillers: FillerCount[];
  fluent?: string;
  feedback?: string[];
  followUp?: string;
  onAnswerFollowUp?: (question: string) => void;
  changes: Change[];
  tip: string;
  seconds?: number;
}) {
  const [speaking, setSpeaking] = useState(false);
  const [speakingFollowUp, setSpeakingFollowUp] = useState(false);
  const totalFillers = fillers.reduce((n, f) => n + f.count, 0);
  const words = (transcript.match(/[A-Za-z']+/g) ?? []).length;
  const wpm = seconds && seconds > 3 ? Math.round((words / seconds) * 60) : null;

  function toggleListen() {
    if (!fluent || typeof speechSynthesis === "undefined") return;
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    speechSynthesis.cancel();
    setSpeakingFollowUp(false);
    const u = new SpeechSynthesisUtterance(fluent);
    u.lang = "en-IN";
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  }

  function toggleFollowUpListen() {
    if (!followUp || typeof speechSynthesis === "undefined") return;
    if (speakingFollowUp) {
      speechSynthesis.cancel();
      setSpeakingFollowUp(false);
      return;
    }
    speechSynthesis.cancel();
    setSpeaking(false);
    const u = new SpeechSynthesisUtterance(followUp);
    u.lang = "en-IN";
    u.rate = 0.95;
    u.onend = () => setSpeakingFollowUp(false);
    u.onerror = () => setSpeakingFollowUp(false);
    setSpeakingFollowUp(true);
    speechSynthesis.speak(u);
  }

  const parts = transcript.split(HIGHLIGHT);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Words" value={words} d={0} />
        <Stat label="Filler words" value={totalFillers} warn={totalFillers > 3} d={0.05} />
        <Stat label="Words per min" value={wpm ?? "–"} d={0.1} />
      </div>

      <div className="panel p-5">
        <p className="label mb-2">What you said</p>
        <p className="text-[16px] leading-loose">
          {parts.map((p, i) =>
            i % 2 === 1 ? (
              <span key={i} className="strike" style={{ "--d": `${0.2 + i * 0.06}s` } as React.CSSProperties}>
                {p}
              </span>
            ) : (
              <span key={i}>{p}</span>
            ),
          )}
        </p>
        <div className="mt-3">
          {fillers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {fillers.map((f) => (
                <span key={f.word} className="rounded-full bg-pen-soft px-2.5 py-1 text-xs font-semibold text-pen">
                  {f.word} ×{f.count}
                </span>
              ))}
            </div>
          )}
          <p className="mt-2 text-sm text-muted">{tip}</p>
        </div>
      </div>

      {fluent && (
        <div className="rise rounded-3xl bg-ok-soft p-5" style={{ "--d": "0.3s" } as React.CSSProperties}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ok">Say it like this</p>
            <button onClick={toggleListen} className="btn bg-ok px-3.5 py-1.5 text-xs text-white">
              {speaking ? (
                <span className="flex h-3.5 items-end gap-0.5" aria-hidden>
                  {[0, 1, 2].map((b) => (
                    <span
                      key={b}
                      className="w-0.5 animate-pulse rounded bg-white"
                      style={{ height: `${6 + b * 3}px`, animationDelay: `${b * 0.15}s` }}
                    />
                  ))}
                </span>
              ) : (
                <PlayIcon />
              )}
              {speaking ? "Stop" : "Listen"}
            </button>
          </div>
          <p className="mt-2 text-lg leading-relaxed">{fluent}</p>
          <p className="mt-2 text-sm text-muted">Listen, then say it out loud yourself two or three times.</p>
        </div>
      )}

      {changes.length > 0 && (
        <div className="panel divide-y divide-line">
          <p className="label px-5 pb-2 pt-4">Grammar</p>
          {changes.map((c, i) => (
            <div key={i} className="px-5 py-4">
              <span className="strike" style={{ animation: "none" }}>
                {c.original}
              </span>{" "}
              <span className="handfix" style={{ animation: "none" }}>
                {c.fixed}
              </span>
              <p className="mt-1.5 text-[15px]">{c.explanation}</p>
              <p className="mt-1 text-xs font-medium text-muted">{CATEGORY_LABELS[c.category]}</p>
            </div>
          ))}
        </div>
      )}

      {feedback && feedback.length > 0 && (
        <div className="panel p-5">
          <p className="label">Coach&apos;s notes</p>
          <ul className="mt-2 space-y-2">
            {feedback.map((f, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pen" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {followUp && (
        <div className="panel border-pen/30 bg-pen-soft/30 p-5">
          <p className="label text-pen">HR follow-up</p>
          <p className="mt-2 text-lg font-semibold leading-snug">{followUp}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleFollowUpListen}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-sunken"
            >
              <PlayIcon />
              {speakingFollowUp ? "Stop" : "Hear follow-up"}
            </button>
            {onAnswerFollowUp && (
              <button
                type="button"
                onClick={() => onAnswerFollowUp(followUp)}
                className="btn-pen py-2 text-sm"
              >
                Answer follow-up
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, warn, d }: { label: string; value: number | string; warn?: boolean; d: number }) {
  return (
    <div className="panel rise p-3 text-center lg:p-4" style={{ "--d": `${d}s` } as React.CSSProperties}>
      <p className={`text-2xl font-bold tabular-nums lg:text-3xl ${warn ? "text-pen" : ""}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
