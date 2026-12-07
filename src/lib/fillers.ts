import type { FillerCount } from "./schema";

/** Filler words and phrases to count in spoken answers. Longer phrases first. */
const FILLERS = [
  "you know",
  "i mean",
  "kind of",
  "sort of",
  "basically",
  "actually",
  "literally",
  "like",
  "so",
  "um",
  "umm",
  "uh",
  "uhh",
  "hmm",
  "er",
  "ah",
];

/**
 * Counts fillers in a transcript. "so" and "like" are only counted when used as fillers
 * (sentence start, between commas), since they're often used correctly ("I like it", "so good").
 */
export function countFillers(transcript: string): FillerCount[] {
  let text = ` ${transcript.toLowerCase().replace(/[“”"]/g, "")} `;
  const counts: FillerCount[] = [];

  for (const word of FILLERS) {
    let re: RegExp;
    if (word === "so") {
      // "So, ..." / "Umm so ..." at the start of a sentence, or "so," on its own
      re = /(^\s*|[.!?]\s+|\b(?:um+|uh+)\s+)so(?=[\s,])|(\s)so(?=\s*,)/g;
    } else if (word === "like") {
      // ", like," or "like, um" — not "I like it"
      re = /(,\s*)like(?=\s*,|\s+(?:um+|uh+)\b)|(\s)like(?=\s*,)/g;
    } else {
      re = new RegExp(`(^|[^a-z])${word.replace(" ", "\\s+")}(?![a-z])`, "g");
    }
    const matches = text.match(re);
    if (matches?.length) {
      const label = word === "umm" ? "um" : word === "uhh" ? "uh" : word;
      const existing = counts.find((c) => c.word === label);
      if (existing) existing.count += matches.length;
      else counts.push({ word: label, count: matches.length });
      text = text.replace(re, (_m, a = "", b = "") => `${a}${b} `);
    }
  }
  return counts.sort((a, b) => b.count - a.count);
}

export function wordCount(text: string) {
  return (text.match(/[A-Za-z']+/g) ?? []).length;
}
