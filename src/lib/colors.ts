import type { Category } from "./schema";

/**
 * One colour per mistake type, so the Progress page reads at a glance.
 * Picked to stay distinct from each other and readable on light and dark backgrounds.
 * Red is kept for the red-pen corrections themselves.
 */
export const CATEGORY_COLORS: Record<Category, string> = {
  tense: "#4f7cff", // blue
  article: "#9b6bff", // violet
  preposition: "#14b8a6", // teal
  "subject-verb": "#f5a524", // amber
  "word-choice": "#ec4899", // pink
  spelling: "#38bdf8", // sky
  punctuation: "#84cc16", // lime
  "sentence-structure": "#f97316", // orange
  indianism: "#e0457b", // raspberry
  hinglish: "#10b981", // emerald
  other: "#94a3b8", // slate
};
