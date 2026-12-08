"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { computeStreak } from "@/lib/streak";

export function useStreak() {
  return useLiveQuery(async () => {
    const [checks, practice, words] = await Promise.all([
      db.checks.orderBy("createdAt").keys(),
      db.practice.orderBy("createdAt").keys(),
      db.words.orderBy("markedAt").keys(),
    ]);
    return computeStreak([...(checks as number[]), ...(practice as number[]), ...(words as number[])]);
  }, []);
}

/** Compact streak pill for the app bar and sidebar. */
export function StreakChip() {
  const streak = useStreak();
  if (!streak) return <span className="h-8 w-14" />;
  const on = streak.current > 0;
  return (
    <span
      title={streak.doneToday ? "Done for today" : "Practise once today to keep your streak"}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${
        on ? "bg-pen-soft text-pen" : "bg-sunken text-muted"
      }`}
    >
      <span className={on ? "flame" : ""} aria-hidden>
        🔥
      </span>
      {streak.current}
      <span className="sr-only">day streak</span>
    </span>
  );
}

/** Larger streak card for result and practice screens. */
export function StreakBadge() {
  const streak = useStreak();
  if (!streak) return null;

  return (
    <div className="panel flex items-center gap-4 p-4">
      <span className={`text-3xl ${streak.current > 0 ? "flame" : ""}`} aria-hidden>
        {streak.current > 0 ? "🔥" : "🌱"}
      </span>
      <div className="flex-1">
        <p className="text-lg font-semibold">
          {streak.current > 0 ? `${streak.current}-day streak` : "Start a streak today"}
        </p>
        <p className="text-sm text-muted">
          {streak.doneToday
            ? "Done for today. See you tomorrow."
            : "Fix a message or practise once a day to keep it going."}
          {streak.longest > 1 && ` Best so far: ${streak.longest} days.`}
        </p>
      </div>
    </div>
  );
}
