import type { CheckRecord, PracticeRecord, WordRecord } from "./db";
import { computeStreak, dayKey } from "./streak";

export interface DayActivity {
  wrote: number; // English or Hinglish checks
  spoke: number; // speaking answers
  practised: number; // practice answers
  learned: number; // words saved or marked known
}

export const total = (d?: DayActivity) => (d ? d.wrote + d.spoke + d.practised + d.learned : 0);

/** Groups everything you did by local calendar day. */
export function activityByDay(checks: CheckRecord[], practice: PracticeRecord[], words: WordRecord[] = []) {
  const map = new Map<string, DayActivity>();
  const get = (t: number) => {
    const k = dayKey(t);
    let d = map.get(k);
    if (!d) map.set(k, (d = { wrote: 0, spoke: 0, practised: 0, learned: 0 }));
    return d;
  };
  for (const c of checks) {
    if (c.source === "speak") get(c.createdAt).spoke++;
    else get(c.createdAt).wrote++;
  }
  for (const p of practice) get(p.createdAt).practised++;
  for (const w of words) get(w.markedAt).learned++;
  return map;
}

/** Monday-first days of the week containing `now`. */
export function currentWeek(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offset = (start.getDay() + 6) % 7; // Monday = 0
  start.setDate(start.getDate() - offset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

/** The last 7 days, oldest first, ending today. */
export function lastSevenDays(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return d;
  });
}

/** Columns of 7 days (Mon..Sun) for the last `weeks` weeks, ending with the current week. */
export function calendarWeeks(weeks: number, now = new Date()) {
  const thisWeek = currentWeek(now);
  return Array.from({ length: weeks }, (_, w) =>
    thisWeek.map((d) => {
      const x = new Date(d);
      x.setDate(d.getDate() - (weeks - 1 - w) * 7);
      return x;
    }),
  );
}

export function summary(checks: CheckRecord[], practice: PracticeRecord[], words: WordRecord[] = [], now = Date.now()) {
  const byDay = activityByDay(checks, practice, words);
  const streak = computeStreak(
    [...checks.map((c) => c.createdAt), ...practice.map((p) => p.createdAt), ...words.map((w) => w.markedAt)],
    now,
  );
  const today = byDay.get(dayKey(now)) ?? { wrote: 0, spoke: 0, practised: 0, learned: 0 };
  const activeDays = byDay.size;
  return { byDay, streak, today, activeDays, now };
}
