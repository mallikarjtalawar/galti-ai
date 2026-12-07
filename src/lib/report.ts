import type { CheckRecord, MistakeRecord } from "./db";
import type { Category } from "./schema";

const DAY = 24 * 60 * 60 * 1000;

export interface WeeklyReport {
  thisWeek: { checks: number; mistakes: number; rate: number };
  lastWeek: { checks: number; mistakes: number; rate: number };
  /** Change in galtis per message, as a % (negative = improving). null if no data last week. */
  rateChange: number | null;
  top: { category: Category; count: number; lastWeek: number }[];
  /** Categories you made last week but not this week. */
  fixed: Category[];
}

/** "This week" = the last 7 days; "last week" = the 7 days before that. */
export function weeklyReport(checks: CheckRecord[], allMistakes: MistakeRecord[], now = Date.now()): WeeklyReport {
  // Hinglish translations are phrases you're learning, not English mistakes.
  const mistakes = allMistakes.filter((m) => m.category !== "hinglish");
  const start = now - 7 * DAY;
  const prevStart = now - 14 * DAY;
  const inThis = (t: number) => t >= start;
  const inLast = (t: number) => t >= prevStart && t < start;

  const sum = (pred: (t: number) => boolean) => {
    const c = checks.filter((x) => pred(x.createdAt)).length;
    const m = mistakes.filter((x) => pred(x.createdAt)).length;
    return { checks: c, mistakes: m, rate: c ? m / c : 0 };
  };
  const thisWeek = sum(inThis);
  const lastWeek = sum(inLast);

  const countBy = (pred: (t: number) => boolean) => {
    const map = new Map<Category, number>();
    for (const m of mistakes) if (pred(m.createdAt)) map.set(m.category, (map.get(m.category) ?? 0) + 1);
    return map;
  };
  const thisCounts = countBy(inThis);
  const lastCounts = countBy(inLast);

  const top = [...thisCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, count]) => ({ category, count, lastWeek: lastCounts.get(category) ?? 0 }));

  const fixed = [...lastCounts.keys()].filter((c) => !thisCounts.has(c));

  const rateChange =
    lastWeek.checks > 0 && lastWeek.rate > 0 && thisWeek.checks > 0
      ? Math.round(((thisWeek.rate - lastWeek.rate) / lastWeek.rate) * 100)
      : null;

  return { thisWeek, lastWeek, rateChange, top, fixed };
}
