import { z } from "zod";

/** Fixed list of mistake categories, so mistakes can be counted over time. */
export const CATEGORIES = [
  "tense",
  "article",
  "preposition",
  "subject-verb",
  "word-choice",
  "spelling",
  "punctuation",
  "sentence-structure",
  "indianism",
  "hinglish",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  tense: "Tense",
  article: "Articles (a / an / the)",
  preposition: "Prepositions",
  "subject-verb": "Subject–verb agreement",
  "word-choice": "Word choice",
  spelling: "Spelling",
  punctuation: "Punctuation",
  "sentence-structure": "Sentence structure",
  indianism: "Indianisms",
  hinglish: "Hinglish → English",
  other: "Other",
};

export const ChangeSchema = z.object({
  original: z.string().describe("The exact wrong words from the user's text"),
  fixed: z.string().describe("The corrected words"),
  category: z.enum(CATEGORIES),
  explanation: z
    .string()
    .describe("One short, simple sentence explaining why. Plain English, no grammar jargon."),
});

export const CheckResultSchema = z.object({
  corrected: z.string().describe("The full corrected text, keeping the user's meaning and tone"),
  changes: z.array(ChangeSchema),
  tip: z
    .string()
    .describe("One short encouraging tip based on the most important mistake, or praise if there are none"),
});

export type Change = z.infer<typeof ChangeSchema>;
export type CheckResult = z.infer<typeof CheckResultSchema>;

export const MODES = ["english", "hinglish"] as const;
export type Mode = (typeof MODES)[number];

export const CONTEXTS = ["general", "chat", "email", "standup", "interview"] as const;
export type ContextPreset = (typeof CONTEXTS)[number];

export const CONTEXT_LABELS: Record<ContextPreset, string> = {
  general: "General",
  chat: "Slack / Chat",
  email: "Email",
  standup: "Standup",
  interview: "Interview",
};

export const MAX_CHARS = 1500;

export const CheckRequestSchema = z.object({
  text: z.string().trim().min(1, "Write something first.").max(MAX_CHARS, "Keep it under 1,500 characters."),
  mode: z.enum(MODES).default("english"),
  context: z.enum(CONTEXTS).default("general"),
});

// ---- Tone switch ----
export const TONES = ["casual", "polite", "formal", "polish"] as const;
export type Tone = (typeof TONES)[number];

export const RewriteRequestSchema = z.object({
  text: z.string().trim().min(1).max(MAX_CHARS),
  tone: z.enum(TONES),
  context: z.enum(CONTEXTS).default("general"),
});

export const RewriteResultSchema = z.object({
  rewritten: z.string().describe("The message rewritten in the requested tone"),
});
export type RewriteResult = z.infer<typeof RewriteResultSchema>;

// ---- Speaking practice ----
export const SpeechFeedbackSchema = z.object({
  corrected: z.string().describe("The transcript with grammar fixed, keeping the speaker's meaning"),
  changes: z.array(ChangeSchema),
  fluent: z
    .string()
    .describe("How a fluent, natural English speaker would say the same answer out loud. Short and spoken-style."),
  feedback: z
    .array(z.string())
    .describe("2 to 3 short, kind, specific tips about grammar, clarity or structure of the answer"),
  followUp: z
    .string()
    .optional()
    .describe("In HR Round mode only: one realistic HR follow-up question probing what the candidate just said; omit otherwise"),
});

export const SpeechWithTranscriptSchema = SpeechFeedbackSchema.extend({
  transcript: z
    .string()
    .describe("Word-for-word transcript of the audio, INCLUDING filler words like um, uh, basically, actually, like"),
});

export type SpeechFeedback = z.infer<typeof SpeechFeedbackSchema>;

export interface FillerCount {
  word: string;
  count: number;
}

export interface SpeakResult extends SpeechFeedback {
  transcript: string;
  fillers: FillerCount[];
  wordCount: number;
  tip: string;
}
