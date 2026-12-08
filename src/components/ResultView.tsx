"use client";

import { useState } from "react";
import { wordDiff } from "@/lib/diff";
import { CATEGORY_LABELS, type Change } from "@/lib/schema";
import { CheckIcon, CopyIcon } from "./Icons";

export function ResultView({
  input,
  corrected,
  changes,
  tip,
  hideDiff = false,
  collapseAfter = 3,
}: {
  input: string;
  corrected: string;
  changes: Change[];
  tip: string;
  /** Show only the final text (for Hinglish → English, where a word diff is noise). */
  hideDiff?: boolean;
  /** On phones, show only the first few corrections until "Show all" is tapped. */
  collapseAfter?: number;
}) {
  const [showAll, setShowAll] = useState(false);
  const hiddenCount = showAll ? 0 : Math.max(0, changes.length - collapseAfter);
  const parts = hideDiff ? [] : wordDiff(input, corrected);
  let changeIndex = 0;

  return (
    <section className="space-y-4">
      {/* The corrected page */}
      <div className="panel px-5 pb-5 pt-4">
        <div className="-mr-2 mb-2 flex items-center justify-between">
          <p className="label">{hideDiff ? "In English" : "Corrected"}</p>
          <CopyButton text={corrected} />
        </div>
        <p className="whitespace-pre-wrap text-[17px] leading-loose lg:text-lg">
          {hideDiff
            ? corrected
            : parts.map((p, i) => {
                if (p.type === "same") return <span key={i}>{p.text}</span>;
                const d = `${0.15 + Math.floor(changeIndex++ / 2) * 0.35}s`;
                return p.type === "removed" ? (
                  <span key={i} className="strike" style={{ "--d": d } as React.CSSProperties}>
                    {p.text}
                  </span>
                ) : (
                  <span key={i} className="handfix" style={{ "--d": d } as React.CSSProperties}>
                    {p.text}
                  </span>
                );
              })}
        </p>
      </div>

      {changes.length === 0 ? (
        <div className="rise flex items-center gap-4 rounded-3xl bg-ok-soft p-5 text-ok">
          <span className="font-hand text-5xl font-bold leading-none">✓</span>
          <div>
            <p className="text-lg font-semibold">No galti. Well written!</p>
            <p className="text-sm opacity-90">{tip}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="panel divide-y divide-line">
            <p className="label px-5 pb-2 pt-4">
              {changes.length} {changes.length === 1 ? "correction" : "corrections"}
            </p>
            {changes.map((c, i) => (
              <div
                key={i}
                className={`rise px-5 py-4 ${i >= collapseAfter && !showAll ? "hidden lg:block" : ""}`}
                style={{ "--d": `${0.2 + i * 0.08}s` } as React.CSSProperties}
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="strike text-[15px]" style={{ animation: "none" }}>
                    {c.original}
                  </span>
                  <span className="handfix" style={{ animation: "none" }}>
                    {c.fixed}
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] leading-relaxed">{c.explanation}</p>
                <p className="mt-1 text-xs font-medium text-muted">{CATEGORY_LABELS[c.category]}</p>
              </div>
            ))}
            {hiddenCount > 0 && (
              <button
                onClick={() => setShowAll(true)}
                className="w-full px-5 py-3.5 text-left text-sm font-semibold text-ballpoint lg:hidden"
              >
                Show {hiddenCount} more correction{hiddenCount === 1 ? "" : "s"}
              </button>
            )}
          </div>
          {tip && (
            <div className="rise rounded-3xl border-l-4 border-pen bg-pen-soft/60 px-5 py-4">
              <p className="text-sm font-semibold text-pen">Remember</p>
              <p className="mt-0.5 text-[15px]">{tip}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard can be blocked; ignore */
        }
      }}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-sunken hover:text-ink"
    >
      {copied ? <CheckIcon className="text-ok" /> : <CopyIcon />}
      {copied ? "Copied" : label}
    </button>
  );
}
