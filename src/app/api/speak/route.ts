import { NextResponse, type NextRequest } from "next/server";
import { analyzeSpeech } from "@/lib/ai/speak";
import { errorResponse, isMock, limited } from "@/lib/api";
import { countFillers, wordCount } from "@/lib/fillers";
import { CONTEXTS, type ContextPreset, type SpeakResult } from "@/lib/schema";

const MAX_BYTES = 4 * 1024 * 1024; // ~4 MB, plenty for 90 seconds of compressed audio

export async function POST(request: NextRequest) {
  const tooFast = limited(request, "speak");
  if (tooFast) return tooFast;

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const question = String(form?.get("question") ?? "").slice(0, 300);
  const rawCtx = String(form?.get("context") ?? "general");
  const context: ContextPreset = (CONTEXTS as readonly string[]).includes(rawCtx) ? (rawCtx as ContextPreset) : "general";
  const hrRound = form?.get("hrRound") === "1";

  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "No recording received. Please try again." }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return NextResponse.json({ error: "Recording is too long. Keep it under a minute." }, { status: 413 });
  }

  if (isMock()) return NextResponse.json(mockSpeak(hrRound));

  try {
    return NextResponse.json(await analyzeSpeech(audio, question, context, hrRound));
  } catch (err) {
    return errorResponse(err);
  }
}

function mockSpeak(hrRound: boolean): SpeakResult {
  const transcript =
    "Umm so basically I am working on a loan application, like, frontend. Actually I am doing the notification history feature since last week, you know.";
  const fillers = countFillers(transcript);
  return {
    transcript,
    corrected:
      "I'm working on the frontend of a loan application. I've been building the notification history feature since last week.",
    changes: [
      { original: "I am doing", fixed: "I've been building", category: "tense", explanation: "With 'since last week', use 'have been + -ing' for something that is still going on." },
      { original: "a loan application, like, frontend", fixed: "the frontend of a loan application", category: "sentence-structure", explanation: "Say the main thing first: 'the frontend of…' is clearer." },
    ],
    fluent: "I'm on the frontend of our loan app. This week I've been building the notification history feature.",
    feedback: [
      "(Mock) Start with the main point: what you build, then the detail.",
      "(Mock) Replace 'basically' and 'actually' with a short pause.",
    ],
    ...(hrRound
      ? { followUp: "What was the toughest part of building that notification history feature, and how did you handle it?" }
      : {}),
    fillers,
    wordCount: wordCount(transcript),
    tip: `${fillers.reduce((n, f) => n + f.count, 0)} filler words. Try a short pause instead of "${fillers[0]?.word}".`,
  };
}
