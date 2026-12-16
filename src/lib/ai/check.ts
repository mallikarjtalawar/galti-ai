import "server-only";
import { CheckResultSchema, RewriteResultSchema, type CheckResult, type ContextPreset, type Mode, type Tone } from "../schema";
import { checkPrompt, rewritePrompt } from "../prompt";
import { runJSON } from "./run";

/** Fix English (or translate Hinglish) and explain every change. */
export async function checkEnglish(
  text: string,
  mode: Mode = "english",
  context: ContextPreset = "general",
): Promise<CheckResult & { provider: string }> {
  const { data, provider } = await runJSON(CheckResultSchema, {
    system: checkPrompt(mode, context),
    text,
  });
  data.changes = data.changes.filter((c) => c.original.trim() !== c.fixed.trim());
  return { ...data, provider };
}

/** Rewrite a message in a casual, polite, formal, or polished tone. */
export async function rewriteTone(text: string, tone: Tone, context: ContextPreset = "general") {
  const { data, provider } = await runJSON(RewriteResultSchema, {
    system: rewritePrompt(tone, context),
    text,
    temperature: 0.5,
  });
  return { ...data, provider };
}
