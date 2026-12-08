"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { weeklyReport } from "@/lib/report";
import { CATEGORY_LABELS } from "@/lib/schema";
import { CATEGORY_COLORS } from "@/lib/colors";

/** Compact "this week" summary: key numbers in one row, plus the change since last week. */
export function ThisWeekCard() {
  const report = useLiveQuery(async () => {
    const [checks, mistakes] = await Promise.all([db.checks.toArray(), db.mistakes.toArray()]);
    return weeklyReport(checks, mistakes);
  }, []);

  if (!report) return <div className="panel h-48" />;
  const { thisWeek, rateChange, fixed, top } = report;
  const topType = top[0]?.category;

  let trend: { text: string; tone: "good" | "bad" | "neutral" };
  if (thisWeek.checks === 0) trend = { text: "Nothing checked in the last 7 days yet.", tone: "neutral" };
  else if (rateChange === null) trend = { text: "First week. Next week you'll see your change.", tone: "neutral" };
  else if (rateChange < 0) trend = { text: `${Math.abs(rateChange)}% fewer galtis per message than last week`, tone: "good" };
  else if (rateChange === 0) trend = { text: "Same galti rate as last week", tone: "neutral" };
  else trend = { text: `${rateChange}% more galtis per message than last week`, tone: "bad" };

  return (
    <section className="panel p-5 lg:p-6">
      <p className="text-lg font-semibold">This week</p>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-line">
        <Num label="Checks" value={thisWeek.checks} />
        <Num label="Galtis" value={thisWeek.mistakes} />
        <Num label="Per message" value={thisWeek.checks ? thisWeek.rate.toFixed(1) : "–"} />
      </dl>

      <p
        className={`mt-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-medium ${
          trend.tone === "good"
            ? "bg-ok-soft text-ok"
            : trend.tone === "bad"
              ? "bg-pen-soft text-pen"
              : "bg-sunken/70 text-muted"
        }`}
      >
        <span aria-hidden>{trend.tone === "good" ? "↓" : trend.tone === "bad" ? "↑" : "•"}</span>
        {trend.text}
      </p>

      {topType && thisWeek.mistakes > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[topType] }} />
          <p className="flex-1 text-sm">
            {rateChange !== null && rateChange > 0 ? "To turn this around, practise " : "Most common this week: "}
            <span className="font-semibold">{CATEGORY_LABELS[topType]}</span> ({top[0].count}×)
          </p>
          <Link href={`/practice?type=${topType}`} className="btn-ink shrink-0 px-4 py-2">
            Practise
          </Link>
        </div>
      )}

      {fixed.length > 0 && thisWeek.checks > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          Cleared this week:
          {fixed.map((c) => (
            <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok">
              <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[c] }} />
              {CATEGORY_LABELS[c]}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function Num({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="px-3 text-center first:pl-0 last:pr-0">
      <dd className="text-3xl font-bold tabular-nums">{value}</dd>
      <dt className="mt-0.5 text-xs text-muted">{label}</dt>
    </div>
  );
}
