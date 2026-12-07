/** Local calendar day key, e.g. "2026-12-07". */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Current streak = consecutive days with at least one check or practice answer,
 * ending today (or yesterday, so the streak isn't "lost" until a full day is missed).
 */
export function computeStreak(timestamps: number[], now = Date.now()) {
  const days = new Set(timestamps.map(dayKey));
  const DAY = 24 * 60 * 60 * 1000;

  const doneToday = days.has(dayKey(now));
  let cursor = doneToday ? now : now - DAY;
  let current = 0;
  while (days.has(dayKey(cursor))) {
    current++;
    cursor -= DAY;
  }

  // Longest streak ever.
  const sorted = [...days].sort();
  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const k of sorted) {
    const [y, m, d] = k.split("-").map(Number);
    const t = new Date(y, m - 1, d).getTime();
    run = prev !== null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = t;
  }

  return { current, longest, doneToday };
}
