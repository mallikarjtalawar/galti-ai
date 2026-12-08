"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { todayKey } from "./words";

/**
 * Today's 5 words. Loaded from this device if already fetched today;
 * otherwise asks the server once (sending words seen before, so none repeat) and keeps the answer.
 */
export function useDailyWords() {
  const [day, setDay] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- "today" depends on the visitor's clock
    setDay(todayKey());
  }, []);

  const today = useLiveQuery(() => (day ? db.dailyWords.get(day) : undefined), [day]);
  const marks = useLiveQuery(() => db.words.toArray(), []);

  useEffect(() => {
    if (!day || today !== undefined) return;
    let cancelled = false;
    (async () => {
      // Double-check (another tab may have fetched), then fetch once.
      if (await db.dailyWords.get(day)) return;
      const past = await db.dailyWords.orderBy("day").reverse().limit(60).toArray();
      const marked = await db.words.toCollection().primaryKeys();
      const exclude = [...new Set([...past.flatMap((d) => d.words.map((w) => w.word.toLowerCase())), ...marked])];
      try {
        const res = await fetch("/api/words", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ day, exclude }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load today's words.");
        if (!cancelled) await db.dailyWords.put({ ...data, fetchedAt: Date.now() });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load today's words.");
      }
    })();
    return () => {
      cancelled = true;
    };
    // `today` is undefined while loading AND when missing; only fetch once the lookup has run.
  }, [day, today, attempt]);

  const retry = () => {
    setError(null);
    setAttempt((a) => a + 1);
  };

  const markOf = (word: string) => marks?.find((m) => m.key === word.toLowerCase())?.status ?? null;
  const doneToday = today ? today.words.filter((w) => markOf(w.word)).length : 0;

  return { day, today, marks, markOf, doneToday, error, retry };
}
