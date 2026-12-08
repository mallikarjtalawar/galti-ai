"use client";

import { useState } from "react";
import type { Word } from "@/lib/words";
import { markWord, saveCheck, type WordRecord } from "@/lib/db";
import { BookmarkIcon, CheckIcon, SpeakerIcon } from "./Icons";
import { ResultView } from "./ResultView";
import type { CheckResult } from "@/lib/schema";

/** Puts the word in bold inside its example sentence. */
export function Highlighted({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-ballpoint/10 px-0.5 font-semibold text-ink">{text.slice(i, i + word.length)}</mark>
      {text.slice(i + word.length)}
    </>
  );
}

export function speak(text: string) {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

export function WordCard({
  word,
  day,
  status,
  showHindi,
  index,
}: {
  word: Word;
  day: string;
  status: WordRecord["status"] | null;
  showHindi: boolean;
  index: number;
}) {
  const [using, setUsing] = useState(false);

  return (
    <article className="panel rise p-5 lg:p-6" style={{ "--d": `${index * 0.06}s` } as React.CSSProperties}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-2xl font-bold tracking-tight">{word.word}</h2>
            <span className="text-sm italic text-muted">{word.partOfSpeech}</span>
          </div>
          {showHindi && <p className="mt-0.5 text-[15px] text-muted">{word.hindi}</p>}
        </div>
        <button
          onClick={() => speak(`${word.word}. ${word.example}`)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sunken text-ink transition-colors hover:bg-line"
          aria-label={`Hear "${word.word}"`}
        >
          <SpeakerIcon />
        </button>
      </div>

      <p className="mt-3 text-[16px]">{word.meaning}</p>
      <p className="mt-3 rounded-2xl bg-sunken/60 px-4 py-3 text-[15px] leading-relaxed">
        &ldquo;
        <Highlighted text={word.example} word={word.word} />
        &rdquo;
      </p>

      {word.dontSay && (
        <p className="mt-3 text-[15px]">
          <span className="text-muted">Instead of </span>
          <span className="strike" style={{ animation: "none" }}>
            {word.dontSay}
          </span>
          <span className="text-muted">, say </span>
          <span className="handfix" style={{ animation: "none" }}>
            {word.word}
          </span>
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => markWord(word, "saved", day)}
          aria-pressed={status === "saved"}
          className={status === "saved" ? "btn bg-ballpoint text-white" : "btn-ghost"}
        >
          <BookmarkIcon className={status === "saved" ? "fill-current" : ""} />
          {status === "saved" ? "Saved to practise" : "Save to practise"}
        </button>
        <button
          onClick={() => markWord(word, "known", day)}
          aria-pressed={status === "known"}
          className={status === "known" ? "btn bg-ok text-white" : "btn-ghost"}
        >
          <CheckIcon />
          {status === "known" ? "I know this" : "I know this"}
        </button>
        <button onClick={() => setUsing((u) => !u)} aria-expanded={using} className="btn text-ballpoint hover:bg-sunken">
          {using ? "Close" : "Use it in a sentence"}
        </button>
      </div>

      {using && <UseIt word={word} />}
    </article>
  );
}

/** Write your own sentence with the word; it goes through the normal English check. */
function UseIt({ word }: { word: Word }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(CheckResult & { input: string }) | null>(null);

  const usedWord = text.toLowerCase().includes(word.word.toLowerCase());

  async function check() {
    const input = text.trim();
    if (!input || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, mode: "english" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not check that.");
      setResult({ ...data, input });
      saveCheck(input, { ...data, source: "write" }).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rise mt-4 space-y-3 border-t border-line pt-4">
      <label className="block text-sm font-semibold text-muted" htmlFor={`use-${word.word}`}>
        Write a sentence about your own day using &ldquo;{word.word}&rdquo;
      </label>
      <div className="rounded-2xl border border-line bg-surface transition-[border-color,box-shadow] focus-within:border-ballpoint/60 focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ballpoint)_18%,transparent)]">
        <textarea
          id={`use-${word.word}`}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 300))}
          rows={2}
          className="block w-full resize-none rounded-t-2xl bg-transparent px-4 pt-3 text-[16px] outline-none"
          placeholder={`e.g. ${word.example}`}
        />
        <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pt-1">
          <span className={`text-xs ${text && !usedWord ? "text-pen" : "text-muted"}`}>
            {text && !usedWord ? `Include "${word.word}"` : text ? "Nice, the word is in there" : ""}
          </span>
          <button onClick={check} disabled={!text.trim() || busy} className="btn-pen px-4 py-2">
            {busy ? "Checking…" : "Check"}
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-pen">{error}</p>}
      {result && <ResultView {...result} collapseAfter={2} />}
    </div>
  );
}
