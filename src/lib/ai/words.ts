import "server-only";
import { DailyWordsSchema, fallbackFor, themeFor, type DailyWords } from "../words";
import { wordsPrompt } from "../prompt";
import { runJSON } from "./run";

/**
 * Five words for the day. Called once per person per day: the browser keeps the result.
 * If every AI is busy, returns the built-in list instead of failing.
 */
export async function dailyWords(day: string, exclude: string[]): Promise<DailyWords & { provider?: string }> {
  const theme = themeFor(day);
  try {
    const { data, provider } = await runJSON(
      DailyWordsSchema,
      { system: wordsPrompt(theme, exclude), text: `Give me today's 5 words for: ${theme}.`, temperature: 0.8 },
      { retries: 0 },
    );
    const seen = new Set(exclude.map((w) => w.toLowerCase()));
    const words = data.words.filter((w) => !seen.has(w.word.toLowerCase()));
    // If the AI repeated old words anyway, top up from the built-in list.
    if (words.length < 5) words.push(...fallbackFor(day, [...exclude, ...words.map((w) => w.word)]).slice(0, 5 - words.length));
    return { day, theme, words, source: "ai", provider };
  } catch (err) {
    console.warn("words: AI unavailable, using built-in list", err instanceof Error ? err.message : err);
    return { day, theme, words: fallbackFor(day, exclude), source: "fallback" };
  }
}
