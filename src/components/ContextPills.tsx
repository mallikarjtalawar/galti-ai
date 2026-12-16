"use client";

import { CONTEXTS, CONTEXT_LABELS, type ContextPreset } from "@/lib/schema";

export function ContextPills({
  value,
  onChange,
  disabled = false,
}: {
  value: ContextPreset;
  onChange: (next: ContextPreset) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Context">
      {CONTEXTS.map((c) => {
        const active = value === c;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(c)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-ink text-bg"
                : "bg-sunken text-muted hover:text-ink"
            } disabled:pointer-events-none disabled:opacity-50`}
          >
            {CONTEXT_LABELS[c]}
          </button>
        );
      })}
    </div>
  );
}
