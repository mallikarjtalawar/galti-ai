import { z } from "zod";

/** One useful word or phrase for the day. */
export const WordSchema = z.object({
  word: z.string().min(1).max(40).describe("The word or short phrase, lowercase unless it is a proper noun"),
  partOfSpeech: z.string().max(20).describe("e.g. verb, noun, adjective, phrase, phrasal verb"),
  meaning: z.string().max(160).describe("Simple meaning in one short sentence a beginner understands"),
  example: z
    .string()
    .max(200)
    .describe("One natural example sentence from Indian office or daily life that CONTAINS the exact word"),
  dontSay: z
    .string()
    .max(80)
    .nullable()
    .describe("A common Indian-English phrase people use instead (e.g. 'revert back'), or null if none"),
  hindi: z.string().max(60).describe("Short Hindi meaning in Devanagari, e.g. 'स्पष्ट करना'"),
});
export type Word = z.infer<typeof WordSchema>;

export const DailyWordsSchema = z.object({
  words: z.array(WordSchema).length(5),
});

export const WordsRequestSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  exclude: z.array(z.string().max(40)).max(400).default([]),
});

export interface DailyWords {
  day: string;
  theme: string;
  words: Word[];
  source: "ai" | "fallback";
}

/** A different work situation each day keeps the words varied. */
export const THEMES = [
  "running meetings",
  "writing emails to clients",
  "giving feedback to a teammate",
  "asking for help",
  "talking about deadlines and delays",
  "standup updates",
  "explaining a technical problem simply",
  "negotiating priorities with a manager",
  "job interviews",
  "small talk with colleagues",
  "disagreeing politely",
  "apologising for a mistake",
  "making requests politely",
  "presenting your work",
  "planning a project",
  "customer support conversations",
  "describing progress and results",
  "following up on pending work",
  "onboarding a new teammate",
  "talking about strengths and goals",
  "handling a difficult conversation",
  "summarising a discussion",
  "phone and video calls",
  "travel and commuting",
  "ordering food and shopping",
  "making plans with friends",
  "talking about health and leave",
  "expressing opinions clearly",
  "saying no without sounding rude",
  "celebrating wins and thanking people",
] as const;

export function themeFor(day: string) {
  const n = day.split("-").reduce((a, p) => a * 31 + Number(p), 7);
  return THEMES[n % THEMES.length];
}

/** Used when the AI is busy, so the card is never empty. Rotates by day. */
export const FALLBACK_WORDS: Word[] = [
  { word: "clarify", partOfSpeech: "verb", meaning: "To make something easier to understand.", example: "Could you clarify what you mean by 'urgent'?", dontSay: "I have one doubt", hindi: "स्पष्ट करना" },
  { word: "get back to you", partOfSpeech: "phrase", meaning: "To reply later with an answer.", example: "Let me check with the team and get back to you by evening.", dontSay: "revert back", hindi: "बाद में जवाब देना" },
  { word: "prioritise", partOfSpeech: "verb", meaning: "To decide what is most important and do it first.", example: "Let's prioritise the payment bug over the new screen.", dontSay: null, hindi: "प्राथमिकता देना" },
  { word: "heads-up", partOfSpeech: "noun", meaning: "An early warning about something coming.", example: "Just a heads-up: the server restarts at 5 PM.", dontSay: null, hindi: "पहले से सूचना" },
  { word: "bring forward", partOfSpeech: "phrasal verb", meaning: "To move a meeting or deadline earlier.", example: "Can we bring forward the review to Thursday?", dontSay: "prepone", hindi: "पहले करना" },
  { word: "follow up", partOfSpeech: "phrasal verb", meaning: "To check again on something you asked about.", example: "I'll follow up with the client tomorrow.", dontSay: null, hindi: "दोबारा पूछना" },
  { word: "feasible", partOfSpeech: "adjective", meaning: "Possible and practical to do.", example: "Is it feasible to ship this by Friday?", dontSay: null, hindi: "संभव" },
  { word: "concise", partOfSpeech: "adjective", meaning: "Short and clear, without extra words.", example: "Please keep the update concise.", dontSay: null, hindi: "संक्षिप्त" },
  { word: "take care of", partOfSpeech: "phrase", meaning: "To handle or deal with something.", example: "I'll take care of the release notes.", dontSay: "do the needful", hindi: "संभाल लेना" },
  { word: "tentative", partOfSpeech: "adjective", meaning: "Not final; may change later.", example: "The launch date is tentative for now.", dontSay: null, hindi: "अस्थायी" },
  { word: "escalate", partOfSpeech: "verb", meaning: "To take a problem to someone more senior.", example: "If it's still failing tomorrow, we'll escalate it.", dontSay: null, hindi: "ऊपर तक ले जाना" },
  { word: "align", partOfSpeech: "verb", meaning: "To agree on the same plan or goal.", example: "Let's align on the scope before we start.", dontSay: null, hindi: "एकमत होना" },
  { word: "workaround", partOfSpeech: "noun", meaning: "A temporary way around a problem.", example: "Until the fix is out, here's a workaround.", dontSay: null, hindi: "अस्थायी उपाय" },
  { word: "on track", partOfSpeech: "phrase", meaning: "Going as planned, likely to finish on time.", example: "We're on track for the demo next week.", dontSay: null, hindi: "समय पर" },
  { word: "I have a question", partOfSpeech: "phrase", meaning: "The natural way to say you want to ask something.", example: "I have a question about the new API.", dontSay: "I have a doubt", hindi: "मेरा एक सवाल है" },
  { word: "postpone", partOfSpeech: "verb", meaning: "To move something to a later time.", example: "We had to postpone the call to Monday.", dontSay: null, hindi: "टालना" },
  { word: "straightforward", partOfSpeech: "adjective", meaning: "Simple and easy to understand or do.", example: "The setup is straightforward once you have the key.", dontSay: null, hindi: "सीधा-सादा" },
  { word: "bandwidth", partOfSpeech: "noun", meaning: "Time or capacity to take on more work.", example: "I don't have the bandwidth for this sprint.", dontSay: null, hindi: "समय / क्षमता" },
  { word: "outcome", partOfSpeech: "noun", meaning: "The result of something.", example: "What was the outcome of the client call?", dontSay: null, hindi: "नतीजा" },
  { word: "loop in", partOfSpeech: "phrasal verb", meaning: "To include someone in a conversation or email.", example: "Let me loop in Priya from the design team.", dontSay: null, hindi: "शामिल करना" },
];

export function fallbackFor(day: string, exclude: string[] = []): Word[] {
  const seen = new Set(exclude.map((w) => w.toLowerCase()));
  const fresh = FALLBACK_WORDS.filter((w) => !seen.has(w.word.toLowerCase()));
  const pool = fresh.length >= 5 ? fresh : FALLBACK_WORDS;
  const start = (day.split("-").reduce((a, p) => a + Number(p), 0) * 5) % pool.length;
  return Array.from({ length: 5 }, (_, i) => pool[(start + i) % pool.length]);
}

/** Today's date in India (the app's main audience), e.g. "2026-12-08". */
export function todayKey(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}
