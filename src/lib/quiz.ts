import type { CheckRecord, MistakeRecord, PracticeRecord } from "./db";

export interface QuizQuestion {
  mistake: MistakeRecord;
  /** Sentence with the phrase blanked out ("I ____ a doubt."), or null if we couldn't place it. */
  context: string | null;
  options: string[];
  answer: string;
}

export const BLANK = "____";

/**
 * Builds a quiz from your own mistakes. Picks the ones you get wrong most
 * (or haven't practised yet), one question per unique mistake.
 */
export function buildQuiz(
  mistakes: MistakeRecord[],
  checks: CheckRecord[],
  practice: PracticeRecord[],
  size = 5,
  random: () => number = Math.random,
): QuizQuestion[] {
  const checkById = new Map(checks.map((c) => [c.id, c]));

  // Score = correct answers − wrong answers. Lower means "needs more practice".
  const score = new Map<number, number>();
  for (const p of practice) {
    score.set(p.mistakeId, (score.get(p.mistakeId) ?? 0) + (p.correct ? 1 : -1));
  }

  // One entry per unique wrong→right pair, keeping the most recent example.
  const unique = new Map<string, MistakeRecord>();
  for (const m of [...mistakes].sort((a, b) => b.createdAt - a.createdAt)) {
    if (!m.original.trim() || !m.fixed.trim()) continue;
    const key = `${m.original.toLowerCase().trim()}→${m.fixed.toLowerCase().trim()}`;
    if (!unique.has(key)) unique.set(key, m);
  }

  const picked = [...unique.values()]
    .map((m) => ({ m, s: (score.get(m.id!) ?? 0) + random() * 0.9 }))
    .sort((a, b) => a.s - b.s)
    .slice(0, size)
    .map(({ m }) => m);

  return picked.map((m) => {
    const corrected = checkById.get(m.checkId)?.corrected ?? "";
    const idx = corrected.indexOf(m.fixed);
    const context =
      idx >= 0 ? corrected.slice(0, idx) + BLANK + corrected.slice(idx + m.fixed.length) : null;

    // Build up to 4 distinct choices: the answer, the original mistake, plus same-category distractors.
    const seen = new Set([m.fixed.toLowerCase().trim(), m.original.toLowerCase().trim()]);
    const extras: string[] = [];
    for (const other of mistakes) {
      if (extras.length >= 2) break;
      if (other.category !== m.category) continue;
      for (const candidate of [other.original, other.fixed]) {
        const norm = candidate.toLowerCase().trim();
        if (!norm || seen.has(norm)) continue;
        seen.add(norm);
        extras.push(candidate);
        if (extras.length >= 2) break;
      }
    }
    const options = shuffle([m.fixed, m.original, ...extras], random);
    return { mistake: m, context: context ? trimContext(context) : null, options, answer: m.fixed };
  });
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Keep the sentence around the blank short enough to read at a glance. */
function trimContext(text: string, radius = 90): string {
  const i = text.indexOf(BLANK);
  const start = Math.max(0, i - radius);
  const end = Math.min(text.length, i + BLANK.length + radius);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}
