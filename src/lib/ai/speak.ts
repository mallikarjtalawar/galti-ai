import "server-only";
import { SpeechFeedbackSchema, SpeechWithTranscriptSchema, type SpeakResult, type SpeechFeedback } from "../schema";
import { SPEAK_AUDIO_PROMPT, SPEAK_TEXT_PROMPT } from "../prompt";
import { countFillers, wordCount } from "../fillers";
import { CheckError } from "./errors";
import { groqTranscribe } from "./groq";
import { activeProviders, runJSON, toUserError } from "./run";

type Result = SpeakResult & { provider: string };

/**
 * Analyses a spoken answer. Two ways, tried in the order of AI_PROVIDERS:
 * - gemini: Gemini listens to the audio directly (keeps fillers, one call)
 * - groq:   Whisper writes out the audio (fast), then a text model gives feedback
 */
export async function analyzeSpeech(audio: Blob, question: string): Promise<Result> {
  const mimeType = audio.type || "audio/webm";

  const plans: Record<string, () => Promise<Result>> = {
    gemini: async () => {
      const data = Buffer.from(await audio.arrayBuffer()).toString("base64");
      // No retries here: if Gemini is busy, the Groq route is quicker than waiting.
      const { data: res, provider } = await runJSON(
        SpeechWithTranscriptSchema,
        {
          system: SPEAK_AUDIO_PROMPT.replace("{QUESTION}", question),
          text: "Here is my spoken answer.",
          audio: { data, mimeType },
        },
        { retries: 0 },
      );
      return { ...finish(res.transcript, res), provider };
    },
    groq: async () => {
      const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : "webm";
      const transcript = await groqTranscribe(audio, `answer.${ext}`);
      if (!transcript) throw new CheckError("bad_output", "No speech was picked up. Move closer to the mic and try again.");
      const { data: res, provider } = await runJSON(SpeechFeedbackSchema, {
        system: SPEAK_TEXT_PROMPT.replace("{QUESTION}", question),
        text: transcript,
      });
      return { ...finish(transcript, res), provider: `whisper+${provider}` };
    },
  };

  const order = activeProviders().map((p) => p.name);
  if (order.length === 0) throw new CheckError("no_provider", "Speaking practice needs a Gemini or Groq key in .env.local.");

  let lastErr: unknown;
  for (const name of order) {
    const started = Date.now();
    try {
      const result = await plans[name]();
      console.info(`speak: ${result.provider} in ${Date.now() - started}ms`);
      return result;
    } catch (err) {
      lastErr = err;
      // "Nothing heard" is a real answer, not a provider problem.
      if (err instanceof CheckError && err.code === "bad_output") throw err;
      console.warn(`speak: ${name} route failed after ${Date.now() - started}ms`);
    }
  }
  throw toUserError(lastErr);
}

function finish(transcript: string, res: SpeechFeedback): SpeakResult {
  const fillers = countFillers(transcript);
  const total = fillers.reduce((n, f) => n + f.count, 0);
  const tip =
    total === 0
      ? "No filler words. Nice and clean!"
      : `${total} filler word${total === 1 ? "" : "s"}. Try a short pause instead of "${fillers[0].word}".`;
  return {
    ...res,
    changes: res.changes.filter((c) => c.original.trim() !== c.fixed.trim()),
    transcript,
    fillers,
    wordCount: wordCount(transcript),
    tip,
  };
}
