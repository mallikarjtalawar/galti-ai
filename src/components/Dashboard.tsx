"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { calendarWeeks, lastSevenDays, summary, total, type DayActivity } from "@/lib/activity";
import { dayKey } from "@/lib/streak";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"]; // indexed by Date.getDay()
const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short" });
const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short" });

export function useActivitySummary() {
  return useLiveQuery(async () => {
    const [checks, practice, words] = await Promise.all([db.checks.toArray(), db.practice.toArray(), db.words.toArray()]);
    return summary(checks, practice, words);
  }, []);
}

/** The red-pen tick, drawn with an animated stroke. */
function Tick({ delay = 0, className = "" }: { delay?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M4.5 12.5c1.6 1.4 3.2 3.2 4.6 5.3C11.6 12.4 15 8 19.8 4.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="draw"
        style={{ "--len": 30, "--d": `${delay}s` } as React.CSSProperties}
      />
    </svg>
  );
}

// ---------------------------------------------------------------- Week streak

export function WeekStreak() {
  const data = useActivitySummary();
  if (!data) return <div className="panel h-52" />;
  const { byDay, streak, now } = data;
  const todayKey = dayKey(now);
  const week = lastSevenDays(new Date(now));
  const doneThisWeek = week.filter((d) => total(byDay.get(dayKey(d.getTime()))) > 0).length;

  return (
    <section className="panel flex flex-col overflow-hidden p-5 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className={`text-4xl ${streak.current > 0 ? "flame" : "opacity-40 grayscale"}`} aria-hidden>
            🔥
          </span>
          <div>
            <p className="text-3xl font-bold leading-none tabular-nums">
              {streak.current}
              <span className="ml-1.5 text-base font-semibold text-muted">
                day{streak.current === 1 ? "" : "s"}
              </span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {streak.current === 0
                ? "Start your streak today"
                : streak.doneToday
                  ? "Done for today"
                  : "Do one thing today to keep it"}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Best</p>
          <p className="text-lg font-semibold tabular-nums">
            {streak.longest} day{streak.longest === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      <ol className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-2 lg:my-auto lg:pt-4" aria-label={`Last 7 days: ${doneThisWeek} of 7 done`}>
        {week.map((d, i) => {
          const key = dayKey(d.getTime());
          const done = total(byDay.get(key)) > 0;
          const isToday = key === todayKey;
          return (
            <li key={key} className="flex flex-col items-center gap-1.5" title={dayFmt.format(d)}>
              <span className={`text-xs font-semibold ${isToday ? "text-pen" : "text-muted"}`}>
                {isToday ? "Today" : DAY_LETTERS[d.getDay()]}
              </span>
              <span
                className={`cell-in relative flex aspect-square w-full max-w-12 items-center justify-center rounded-full ${
                  done ? "bg-pen-soft text-pen" : isToday ? "border-2 border-dashed border-pen/60" : "bg-sunken"
                }`}
                style={{ "--d": `${i * 0.04}s` } as React.CSSProperties}
              >
                {done ? (
                  <Tick className="h-3/5 w-3/5" delay={0.2 + i * 0.08} />
                ) : (
                  <span className="text-sm tabular-nums text-muted">{d.getDate()}</span>
                )}
              </span>
              <span className="sr-only">{done ? "done" : isToday ? "today, not done yet" : "missed"}</span>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-sm text-muted">
        <span className="font-semibold text-ink">{doneThisWeek} of the last 7</span> days practised
      </p>
    </section>
  );
}

// ---------------------------------------------------------------- Today's goals

const GOALS: { key: keyof DayActivity; label: string; href: string; cta: string }[] = [
  { key: "wrote", label: "Check one message", href: "/", cta: "Write" },
  { key: "spoke", label: "Speak on one topic", href: "/speak", cta: "Speak" },
  { key: "practised", label: "Do one practice round", href: "/practice", cta: "Practise" },
  { key: "learned", label: "Go through today's 5 words", href: "/words", cta: "Learn" },
];

export function TodayGoals() {
  const data = useActivitySummary();
  if (!data) return <div className="panel h-52" />;
  const { today } = data;
  const isDone = (g: (typeof GOALS)[number]) => (g.key === "learned" ? today.learned >= 5 : today[g.key] > 0);
  const done = GOALS.filter(isDone).length;
  const all = GOALS.length;
  const r = 30;
  const c = 2 * Math.PI * r;

  return (
    <section className="panel p-5 lg:p-6">
      <div className="flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0">
          <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="36" cy="36" r={r} fill="none" stroke="var(--sunken)" strokeWidth="7" />
            <circle
              cx="36"
              cy="36"
              r={r}
              fill="none"
              stroke={done === all ? "var(--ok)" : "var(--ballpoint)"}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - done / all)}
              className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums">
            {done}/{all}
          </span>
        </div>
        <div>
          <p className="text-lg font-semibold">Today&apos;s goals</p>
          <p className="text-sm text-muted">
            {done === all ? "All done. Great day!" : done === 0 ? "Four small things, about 10 minutes." : "Keep going."}
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-2">
        {GOALS.map((g, i) => {
          const goalDone = isDone(g);
          return (
            <li key={g.key} className="flex items-center gap-3 rounded-2xl bg-sunken/60 px-3 py-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  goalDone ? "bg-pen-soft text-pen" : "border-2 border-line"
                }`}
              >
                {goalDone && <Tick className="h-4 w-4" delay={0.15 + i * 0.1} />}
              </span>
              <span className={`flex-1 text-[15px] ${goalDone ? "text-muted line-through decoration-pen/50" : ""}`}>
                {g.label}
              </span>
              {!goalDone && (
                <Link href={g.href} className="rounded-full bg-surface px-3 py-1 text-sm font-semibold text-pen hover:bg-pen-soft">
                  {g.cta}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- Activity calendar

const WEEKS = 26;
const PHONE_WEEKS = 16; // older weeks are hidden on small screens

function level(n: number) {
  if (n === 0) return 0;
  if (n <= 2) return 1;
  if (n <= 5) return 2;
  if (n <= 9) return 3;
  return 4;
}
const LEVEL_BG = [
  "var(--sunken)",
  "color-mix(in oklab, var(--ok) 28%, var(--sunken))",
  "color-mix(in oklab, var(--ok) 52%, var(--sunken))",
  "color-mix(in oklab, var(--ok) 76%, var(--sunken))",
  "var(--ok)",
];

export function ActivityCalendar() {
  const data = useActivitySummary();
  if (!data) return <div className="panel h-56" />;
  const { byDay, activeDays, now } = data;
  const weeks = calendarWeeks(WEEKS, new Date(now));
  const todayKey = dayKey(now);

  return (
    <section className="panel p-5 lg:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-lg font-semibold">Activity</p>
        <p className="text-sm text-muted">
          {activeDays} active day{activeDays === 1 ? "" : "s"}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto [scrollbar-width:none]">
        <div
          className="grid w-full grid-flow-col gap-[3px] lg:gap-1"
          style={{ gridTemplateRows: "auto repeat(7, auto)", gridAutoColumns: "minmax(12px, 1fr)" }}
        >
          {weeks.map((week, w) => {
            const first = week[0];
            const showMonth = w === 0 || first.getMonth() !== weeks[w - 1][0].getMonth();
            return (
              // "contents" keeps the cells in the parent grid; old weeks only show on wide screens
              <div key={w} className={w < WEEKS - PHONE_WEEKS ? "hidden lg:contents" : "contents"}>
                <span className="h-4 whitespace-nowrap text-[10px] leading-4 text-muted">
                  {showMonth ? monthFmt.format(first) : ""}
                </span>
                {week.map((d, i) => {
                  const key = dayKey(d.getTime());
                  const a = byDay.get(key);
                  const n = total(a);
                  const future = d.getTime() > now && key !== todayKey;
                  return (
                    <span
                      key={key}
                      title={
                        future
                          ? undefined
                          : `${dayFmt.format(d)}: ${n === 0 ? "nothing" : `${a!.wrote} written, ${a!.spoke} spoken, ${a!.practised} practised, ${a!.learned} words`}`
                      }
                      className={`cell-in aspect-square w-full rounded-[4px] lg:rounded-md ${
                        key === todayKey ? "ring-2 ring-ink/70 ring-offset-1 ring-offset-surface" : ""
                      }`}
                      style={
                        {
                          background: future ? "transparent" : LEVEL_BG[level(n)],
                          "--d": `${(w * 7 + i) * 0.002}s`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted">
        Less
        {LEVEL_BG.map((bg, i) => (
          <span key={i} className="h-3 w-3 rounded-[3px]" style={{ background: bg }} />
        ))}
        More
      </div>
    </section>
  );
}
