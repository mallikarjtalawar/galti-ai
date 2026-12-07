import "server-only";
import { CheckResultSchema, RewriteResultSchema, type CheckResult, type Mode, type Tone } from "../schema";
import { HINGLISH_PROMPT, SYSTEM_PROMPT, rewritePrompt } from "../prompt";
import { runJSON } from "./run";

/** Fix English (or translate Hinglish) and explain every change. */
export async function checkEnglish(text: string, mode: Mode = "english"): Promise<CheckResult & { provider: string }> {
  const { data, provider } = await runJSON(CheckResultSchema, {
    system: mode === "hinglish" ? HINGLISH_PROMPT : SYSTEM_PROMPT,
    text,
  });
  data.changes = data.changes.filter((c) => c.original.trim() !== c.fixed.trim());
  return { ...data, provider };
}

/** Rewrite a message in a casual, polite or formal tone. */
export async function rewriteTone(text: string, tone: Tone) {
  const { data, provider } = await runJSON(RewriteResultSchema, {
    system: rewritePrompt(tone),
    text,
    temperature: 0.5,
  });
  return { ...data, provider };
}
