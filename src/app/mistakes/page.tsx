"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { clearAll, db, type MistakeRecord } from "@/lib/db";
import { CATEGORY_LABELS, type Category } from "@/lib/schema";
import { CATEGORY_COLORS } from "@/lib/colors";
import { ActivityCalendar, TodayGoals, WeekStreak } from "@/components/Dashboard";
import { ThisWeekCard } from "@/components/WeeklyReport";
import { PageHeader } from "@/components/PageHeader";
import { ReminderCard } from "@/components/ReminderCard";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface Group {
  category: Category;
  items: MistakeRecord[];
  thisWeek: number;
}

export default function ProgressPage() {
  const mistakes = useLiveQuery(() => db.mistakes.orderBy("createdAt").reverse().toArray(), []);

  const groups = useMemo(() => {
    if (!mistakes) return null;
    // eslint-disable-next-line react-hooks/purity -- "this week" is relative to now
    const weekAgo = Date.now() - WEEK_MS;
    const map = new Map<Category, MistakeRecord[]>();
    for (const m of mistakes) map.set(m.category, [...(map.get(m.category) ?? []), m]);
    return [...map.entries()]
      .map(([category, items]): Group => ({ category, items, thisWeek: items.filter((m) => m.createdAt >= weekAgo).length }))
      .sort((a, b) => b.items.length - a.items.length);
  }, [mistakes]);

  // Hinglish translations are phrases to learn, not mistakes, so they never become the focus.
  const focus = groups?.find((g) => g.category !== "hinglish") ?? null;

  return (
    <div>
      <PageHeader title="Progress">Your streak, today&apos;s goals, and the galtis you repeat most.</PageHeader>

      <div className="space-y-4 lg:space-y-6">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
          <WeekStreak />
          <TodayGoals />
        </div>
        <ReminderCard />
        <ActivityCalendar />

        {!groups ? null : groups.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-line p-8 text-center">
            <p className="text-lg font-semibold">No galtis recorded yet</p>
            <p className="mt-1 text-muted">Check a few messages and your patterns will show up here.</p>
            <Link href="/" className="btn-pen mt-5">
              Check a message
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
            <div className="space-y-4 lg:space-y-6">
              {focus && <FocusCard group={focus} />}
              <ThisWeekCard />
            </div>
            <div className="space-y-3">
              <Breakdown groups={groups} total={mistakes!.length} />
              <button
                onClick={() => {
                  if (confirm("Delete all history and mistakes from this device?")) clearAll();
                }}
                className="px-1 text-sm text-muted underline-offset-4 hover:text-pen hover:underline"
              >
                Delete all my data from this device
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FocusCard({ group }: { group: Group }) {
  const color = CATEGORY_COLORS[group.category];
  const latest = group.items[0];
  return (
    <section className="panel relative overflow-hidden p-5 lg:p-6">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: color }} aria-hidden />
      <p className="text-sm font-semibold text-muted">Focus on this</p>
      <div className="mt-1 flex items-center gap-2.5">
        <span className="h-3 w-3 rounded-full" style={{ background: color }} />
        <p className="text-2xl font-bold tracking-tight">{CATEGORY_LABELS[group.category]}</p>
        <span className="ml-auto rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold tabular-nums text-muted">
          {group.items.length}×
        </span>
      </div>
      <p className="mt-4 rounded-2xl bg-sunken/60 px-4 py-3 text-[15px]">
        <span className="strike" style={{ animation: "none" }}>
          {latest.original}
        </span>{" "}
        <span className="handfix" style={{ animation: "none" }}>
          {latest.fixed}
        </span>
      </p>
      <p className="mt-2 text-sm text-muted">{latest.explanation}</p>
      <Link href={`/practice?type=${group.category}`} className="btn-pen mt-5 px-6 py-3">
        Practise {CATEGORY_LABELS[group.category].split(" (")[0].toLowerCase()}
      </Link>
    </section>
  );
}

function Breakdown({ groups, total }: { groups: Group[]; total: number }) {
  const [open, setOpen] = useState<Category | null>(null);

  return (
    <section className="panel p-5 lg:p-6">
      <div className="flex items-baseline justify-between">
        <p className="text-lg font-semibold">Your galtis</p>
        <p className="text-sm tabular-nums text-muted">{total} in total</p>
      </div>

      {/* One stacked bar: how your mistakes split by type */}
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-sunken" role="img" aria-label="Mistakes by type">
        {groups.map((g, i) => (
          <span
            key={g.category}
            className="grow-x h-full first:rounded-l-full last:rounded-r-full"
            style={
              {
                width: `${(g.items.length / total) * 100}%`,
                background: CATEGORY_COLORS[g.category],
                marginLeft: i ? 2 : 0,
                "--d": `${i * 0.06}s`,
              } as React.CSSProperties
            }
            title={`${CATEGORY_LABELS[g.category]}: ${g.items.length}`}
          />
        ))}
      </div>

      <ul className="mt-4 -mx-2">
        {groups.map((g) => {
          const isOpen = open === g.category;
          const pct = Math.round((g.items.length / total) * 100);
          return (
            <li key={g.category}>
              <button
                onClick={() => setOpen(isOpen ? null : g.category)}
                aria-expanded={isOpen}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors ${
                  isOpen ? "bg-sunken" : "hover:bg-sunken/60"
                }`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[g.category] }} />
                <span className="flex-1 text-[15px] font-medium">{CATEGORY_LABELS[g.category]}</span>
                <span className="w-10 text-right text-sm tabular-nums text-muted">{pct}%</span>
                <span className="w-8 text-right text-[15px] font-semibold tabular-nums">{g.items.length}</span>
                <svg
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div
                className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                {/* inert: collapsed content can't be tabbed into or read by screen readers */}
                <div className="overflow-hidden" inert={!isOpen}>
                  <div className="ml-[1.1rem] border-l-2 py-3 pl-4 pr-2" style={{ borderColor: CATEGORY_COLORS[g.category] }}>
                  <Link href={`/practice?type=${g.category}`} className="btn-ink mb-4 px-4">
                    Practise these {g.items.length}
                  </Link>
                  <ul className="space-y-3">
                    {g.items.slice(0, 12).map((m) => (
                      <li key={m.id} className="text-[15px]">
                        <span className="strike" style={{ animation: "none" }}>
                          {m.original}
                        </span>{" "}
                        <span className="handfix" style={{ animation: "none" }}>
                          {m.fixed}
                        </span>
                        <p className="mt-0.5 text-sm text-muted">{m.explanation}</p>
                      </li>
                    ))}
                  </ul>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
