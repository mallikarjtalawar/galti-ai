"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { CloseIcon } from "./Icons";

const KEY = "galti:intro-done";

const STEPS = [
  { title: "Write", body: "Paste a message, or say an answer on Speak." },
  { title: "We mark the galtis", body: "Each fix comes with a one-line reason and is saved." },
  { title: "Practise them", body: "One-minute rounds built only from your own mistakes." },
];

/** First-visit explainer of the Write → Save → Practise loop. Hidden once dismissed or once you have history. */
export function Intro() {
  const checks = useLiveQuery(() => db.checks.count(), []);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is only readable after mount
      setDismissed(localStorage.getItem(KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (dismissed || checks === undefined || checks > 0) return null;

  function close() {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode: it just shows again next time */
    }
  }

  return (
    <section className="panel rise relative mb-5 p-5" aria-label="How Galti works">
      <button
        onClick={close}
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
        aria-label="Close"
      >
        <CloseIcon />
      </button>
      <p className="pr-10 font-semibold">How Galti helps you improve</p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3 sm:flex-col sm:gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pen-soft font-hand text-xl font-bold text-pen">
              {i + 1}
            </span>
            <div>
              <p className="text-[15px] font-semibold">{s.title}</p>
              <p className="text-sm text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <button onClick={close} className="btn-ink mt-5">
        Got it
      </button>
    </section>
  );
}
