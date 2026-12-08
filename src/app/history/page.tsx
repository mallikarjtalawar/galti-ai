"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteCheck, type CheckRecord } from "@/lib/db";
import { ResultView } from "@/components/ResultView";
import { SpeakResultView } from "@/components/SpeakResultView";
import { PageHeader } from "@/components/PageHeader";
import { MicIcon, PenIcon } from "@/components/Icons";

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function HistoryPage() {
  const checks = useLiveQuery(() => db.checks.orderBy("createdAt").reverse().toArray(), []);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = checks?.find((c) => c.id === selectedId) ?? null;

  return (
    <div>
      <PageHeader title="History">Everything you&apos;ve checked. It&apos;s saved only on this device.</PageHeader>

      {checks === undefined ? null : checks.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-line p-8 text-center">
          <p className="text-lg font-semibold">Nothing here yet</p>
          <p className="mt-1 text-muted">Your checks and spoken answers will be listed here.</p>
          <Link href="/" className="btn-pen mt-5">
            Check a message
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <ul className="panel divide-y divide-line self-start overflow-hidden">
            {checks.map((c) => {
              const isSel = c.id === selectedId;
              return (
                <li key={c.id}>
                  <button
                    onClick={() => setSelectedId(isSel ? null : c.id!)}
                    className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors ${
                      isSel ? "bg-sunken" : "hover:bg-sunken/60"
                    }`}
                    aria-expanded={isSel}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        c.changes.length ? "bg-pen-soft text-pen" : "bg-ok-soft text-ok"
                      }`}
                    >
                      {c.source === "speak" ? <MicIcon width={16} height={16} /> : <PenIcon width={16} height={16} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[15px]">
                        {c.source === "speak" && c.question ? c.question : c.input}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {fmt.format(c.createdAt)}
                        {c.source === "hinglish" && ", Hinglish"}
                        {c.source === "speak" && ", spoken"}
                        {", "}
                        {c.changes.length ? `${c.changes.length} galti${c.changes.length === 1 ? "" : "s"}` : "no galtis"}
                      </span>
                    </span>
                  </button>
                  {/* On phones the detail opens inline */}
                  {isSel && (
                    <div className="rise border-t border-line bg-bg p-4 lg:hidden">
                      <Detail check={c} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="hidden lg:block">
            {selected ? (
              <div key={selected.id} className="rise sticky top-10">
                <Detail check={selected} />
              </div>
            ) : (
              <div className="flex min-h-80 items-center justify-center rounded-3xl border-2 border-dashed border-line p-10 text-center text-muted">
                Pick an entry to see the corrections.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ check: c }: { check: CheckRecord }) {
  return (
    <div className="space-y-3">
      {c.source === "speak" ? (
        <>
          {c.question && <p className="font-semibold">{c.question}</p>}
          <SpeakResultView
            transcript={c.input}
            fillers={c.fillers ?? []}
            fluent={c.fluent}
            feedback={c.feedback}
            changes={c.changes}
            tip={c.tip}
          />
        </>
      ) : (
        <ResultView
          input={c.input}
          corrected={c.corrected}
          changes={c.changes}
          tip={c.tip}
          hideDiff={c.source === "hinglish"}
        />
      )}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        {c.changes.length > 0 && (
          <Link href={`/practice?check=${c.id}`} className="btn-ink">
            Practise these {c.changes.length}
          </Link>
        )}
        {c.source === "speak" && c.question && (
          <Link href={`/speak?topic=${encodeURIComponent(c.question)}`} className="btn-ghost">
            Answer this topic again
          </Link>
        )}
        <button
          onClick={() => {
            if (confirm("Delete this entry and its mistakes?")) deleteCheck(c.id!);
          }}
          className="px-2 py-2 text-sm text-muted hover:text-pen"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
