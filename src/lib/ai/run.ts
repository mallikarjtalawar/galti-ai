import "server-only";
import { z } from "zod";
import { CheckError, ProviderError, isRetryable } from "./errors";
import { gemini } from "./gemini";
import { groq } from "./groq";
import type { AIRequest, Provider } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const INVALID = "Output did not match the schema";

/** Providers with a key, in the order set by AI_PROVIDERS (default: gemini,groq). */
export function activeProviders(): Provider[] {
  const all: Record<string, Provider> = { gemini, groq };
  const order = (process.env.AI_PROVIDERS || "gemini,groq").split(",").map((s) => s.trim());
  return order.map((n) => all[n]).filter((p): p is Provider => Boolean(p?.enabled()));
}

/** JSON Schema generated from a Zod schema (single source of truth). */
export function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _meta, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  void _meta;
  return rest;
}

/**
 * Runs a JSON request through the provider chain:
 * each model gets one retry on a busy error, then we move to the next model / provider.
 */
export async function runJSON<T extends z.ZodType>(
  schema: T,
  req: Omit<AIRequest, "schema">,
  opts: { retries?: number; only?: string } = {},
): Promise<{ data: z.infer<T>; provider: string }> {
  const retries = opts.retries ?? 1;
  const list = activeProviders().filter((p) => (!req.audio || p.supportsAudio) && (!opts.only || p.name === opts.only));
  if (list.length === 0) {
    throw new CheckError(
      "no_provider",
      req.audio
        ? "Speaking practice needs a Gemini key (or a Groq key for the transcript fallback)."
        : "No AI key found. Add GEMINI_API_KEY or GROQ_API_KEY to .env.local.",
    );
  }

  const full: AIRequest = { ...req, schema: jsonSchemaOf(schema) };
  const attempts = list.flatMap((p) => p.models().map((model) => ({ p, model })));
  let lastErr: unknown;
  let sawQuota = false;

  for (const { p, model } of attempts) {
    for (let tries = 0; tries <= retries; tries++) {
      try {
        const raw = await p.generate(full, model);
        const data = parseJSON(schema, raw);
        if (data !== null) return { data, provider: `${p.name}:${model}` };
        lastErr = new ProviderError(p.name, undefined, INVALID);
        console.warn(`${p.name}/${model} returned invalid JSON`);
        break;
      } catch (err) {
        lastErr = err;
        const status = err instanceof ProviderError ? err.status : undefined;
        if (status === 429) sawQuota = true;
        console.warn(`${p.name}/${model} failed (${status ?? "no status"})`);
        if (!isRetryable(status) || status === 429) break;
        if (tries < retries) await sleep(600);
      }
    }
  }

  throw toUserError(lastErr, sawQuota);
}

export function toUserError(lastErr: unknown, sawQuota = false): CheckError {
  console.error("All AI providers failed", lastErr);
  if (lastErr instanceof CheckError) return lastErr;
  const status = lastErr instanceof ProviderError ? lastErr.status : undefined;
  if (sawQuota || status === 429) return new CheckError("quota", "Free AI quota is used up for now. Try again in a minute.");
  if (isRetryable(status)) return new CheckError("busy", "The AI is very busy right now. Please try again in a minute.");
  if (lastErr instanceof ProviderError && lastErr.message === INVALID) {
    return new CheckError("bad_output", "The AI returned something unexpected. Please try again.");
  }
  // In development, show the real reason (bad key, unknown model, ...) to make setup easier.
  const detail =
    process.env.NODE_ENV === "development" && lastErr instanceof Error ? ` (${lastErr.message.slice(0, 300)})` : "";
  return new CheckError("upstream", `The AI service is not responding right now.${detail}`);
}

function parseJSON<T extends z.ZodType>(schema: T, raw: string): z.infer<T> | null {
  let json: unknown;
  try {
    // Some models wrap JSON in ```json fences; strip them.
    json = JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return null;
  }
  const result = schema.safeParse(json);
  return result.success ? result.data : null;
}
