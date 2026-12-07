"use client";

import { useEffect, useState } from "react";
import { TOPIC_GROUPS } from "@/lib/questions";
import { CloseIcon } from "./Icons";

/** Bottom sheet on phones, centred dialog on desktop, for choosing what to talk about. */
export function TopicSheet({
  open,
  value,
  onPick,
  onClose,
}: {
  open: boolean;
  value: string;
  onPick: (topic: string) => void;
  onClose: () => void;
}) {
  const initialGroup = Math.max(
    0,
    TOPIC_GROUPS.findIndex((g) => (g.topics as readonly string[]).includes(value)),
  );
  const [group, setGroup] = useState(initialGroup);
  const [own, setOwn] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const pick = (t: string) => {
    onPick(t);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label="Choose a topic">
      <button aria-label="Close" onClick={onClose} className="backdrop absolute inset-0 bg-ink/40 backdrop-blur-[2px]" />

      <div className="sheet relative flex max-h-[85vh] w-full flex-col rounded-t-3xl bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl lg:max-h-[80vh] lg:max-w-xl lg:rounded-3xl">
        {/* grab handle on phones */}
        <span className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line lg:hidden" aria-hidden />

        <div className="flex items-center justify-between px-5 pb-2 pt-3 lg:px-6 lg:pt-5">
          <p className="text-xl font-bold tracking-tight">What do you want to talk about?</p>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-sunken hover:text-ink" aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="overflow-x-auto px-5 [scrollbar-width:none] lg:px-6">
          <div className="flex w-max gap-2 py-1">
            {TOPIC_GROUPS.map((g, i) => (
              <button
                key={g.name}
                onClick={() => setGroup(i)}
                aria-pressed={group === i}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  group === i ? "bg-ink text-surface" : "bg-sunken text-muted hover:text-ink"
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <ul key={group} className="mt-2 flex-1 space-y-1 overflow-y-auto px-3 pb-2 lg:px-4">
          {TOPIC_GROUPS[group].topics.map((t, i) => {
            const selected = t === value;
            return (
              <li key={t} className="rise" style={{ "--d": `${i * 0.02}s` } as React.CSSProperties}>
                <button
                  onClick={() => pick(t)}
                  aria-pressed={selected}
                  className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left text-[15px] transition-colors ${
                    selected ? "bg-pen-soft" : "hover:bg-sunken"
                  }`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${selected ? "bg-pen" : "bg-line"}`} />
                  {t}
                </button>
              </li>
            );
          })}
        </ul>

        <form
          className="flex gap-2 border-t border-line px-5 py-4 lg:px-6"
          onSubmit={(e) => {
            e.preventDefault();
            const t = own.trim();
            if (t) pick(t);
          }}
        >
          <input
            value={own}
            onChange={(e) => setOwn(e.target.value.slice(0, 200))}
            placeholder="Or type your own topic"
            className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2.5 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:border-ballpoint/60 focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ballpoint)_18%,transparent)]"
            aria-label="Your own topic"
          />
          <button type="submit" disabled={!own.trim()} className="btn-ink">
            Use this
          </button>
        </form>
      </div>
    </div>
  );
}
