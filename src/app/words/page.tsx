"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { useDailyWords } from "@/lib/use-daily-words";
import { WordCard, speak } from "@/components/WordCard";
import { PageHeader } from "@/components/PageHeader";
import { CloseIcon, SpeakerIcon } from "@/components/Icons";

const HINDI_KEY = "galti:show-hindi";

export default function WordsPage() {
  const { day, today, marks, markOf, doneToday, error, retry } = useDailyWords();
  const [showHindi, setShowHindi] = useState(true);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is only readable after mount
      setShowHindi(localStorage.getItem(HINDI_KEY) !== "0");
    } catch {
      /* keep default */
    }
  }, []);

  function toggleHindi() {
    setShowHindi((v) => {
      try {
        localStorage.setItem(HINDI_KEY, v ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !v;
    });
  }

  const saved = (marks ?? []).filter((m) => m.status === "saved").sort((a, b) => b.markedAt - a.markedAt);
  const known = (marks ?? []).filter((m) => m.status === "known").length;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
      <div>
        <PageHeader title="Today's words">Five useful words for work and daily life. New ones every day.</PageHeader>

        <div className="mb-5 flex flex-wrap items-center gap-3">
          {today && (
            <span className="rounded-full bg-ballpoint/10 px-3 py-1.5 text-sm font-semibold text-ballpoint">
              Theme: {today.theme}
            </span>
          )}
          <span className="text-sm tabular-nums text-muted">{doneToday} of 5 done</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${(doneToday / 5) * 100}%` }} />
          </div>
          <button
            onClick={toggleHindi}
            aria-pressed={showHindi}
            className="ml-auto inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-sm font-medium text-muted hover:text-ink"
          >
            {showHindi ? "Hide Hindi" : "Show Hindi"}
          </button>
        </div>

        {error && !today ? (
          <div className="panel p-6">
            <p className="font-semibold">Today&apos;s words didn&apos;t load</p>
            <p className="mt-1 text-sm text-muted">{error}</p>
            <button onClick={retry} className="btn-ink mt-4">
              Try again
            </button>
          </div>
        ) : !today || !day ? (
          <div className="space-y-4" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="panel space-y-3 p-6">
                <div className="loading-line h-7 w-40 rounded-full" />
                <div className="loading-line h-4 w-10/12 rounded-full" />
                <div className="loading-line h-12 w-full rounded-2xl" />
              </div>
            ))}
            <p className="text-center text-sm text-muted">Picking today&apos;s words…</p>
          </div>
        ) : (
          <div className="space-y-4">
            {today.words.map((w, i) => (
              <WordCard key={w.word} word={w} day={day} status={markOf(w.word)} showHindi={showHindi} index={i} />
            ))}
            {doneToday === 5 && (
              <div className="rise flex items-center gap-4 rounded-3xl bg-ok-soft p-5 text-ok">
                <span className="font-hand text-5xl font-bold leading-none">✓</span>
                <div>
                  <p className="text-lg font-semibold">All 5 done for today</p>
                  <p className="text-sm opacity-90">New words tomorrow. Saved ones show up in Practice.</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-10 lg:self-start">
        <section className="panel p-5 lg:p-6">
          <div className="flex items-baseline justify-between">
            <p className="text-lg font-semibold">Saved words</p>
            <p className="text-sm tabular-nums text-muted">
              {saved.length} saved, {known} known
            </p>
          </div>
          {saved.length === 0 ? (
            <p className="mt-2 text-[15px] text-muted">
              Tap &ldquo;Save to practise&rdquo; on a word and it will come back in Practice until it sticks.
            </p>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line">
                {saved.slice(0, 30).map((m) => (
                  <li key={m.key} className="flex items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{m.data.word}</p>
                      <p className="truncate text-sm text-muted">{m.data.meaning}</p>
                    </div>
                    <button
                      onClick={() => speak(m.data.word)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
                      aria-label={`Hear "${m.data.word}"`}
                    >
                      <SpeakerIcon />
                    </button>
                    <button
                      onClick={() => db.words.delete(m.key)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-pen"
                      aria-label={`Remove "${m.data.word}"`}
                    >
                      <CloseIcon width={16} height={16} />
                    </button>
                  </li>
                ))}
              </ul>
              <Link href="/practice?words=1" className="btn-pen mt-4 w-full py-3">
                Practise saved words
              </Link>
            </>
          )}
        </section>
      </aside>
    </div>
  );
}
