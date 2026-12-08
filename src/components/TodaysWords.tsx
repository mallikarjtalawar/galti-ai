"use client";

import Link from "next/link";
import { useDailyWords } from "@/lib/use-daily-words";
import { BookIcon } from "./Icons";

/** Compact "Today's words" teaser for the Fix screen. */
export function TodaysWordsCard() {
  const { today, markOf, doneToday } = useDailyWords();

  return (
    <Link
      href="/words"
      className="panel group block p-4 transition-colors hover:border-ballpoint/40"
      aria-label={`Today's words, ${doneToday} of 5 done`}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ballpoint/10 text-ballpoint">
          <BookIcon width={18} height={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Today&apos;s 5 words</p>
          <p className="truncate text-sm text-muted">{today ? `Theme: ${today.theme}` : "Picking today's words…"}</p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-muted">{doneToday}/5</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {today
          ? today.words.map((w) => {
              const done = !!markOf(w.word);
              return (
                <span
                  key={w.word}
                  className={`rounded-full px-2.5 py-1 text-sm font-medium ${
                    done ? "bg-ok-soft text-ok" : "bg-sunken text-ink"
                  }`}
                >
                  {done && "✓ "}
                  {w.word}
                </span>
              );
            })
          : [0, 1, 2, 3, 4].map((i) => <span key={i} className="loading-line h-7 w-20 rounded-full" />)}
      </div>
    </Link>
  );
}
