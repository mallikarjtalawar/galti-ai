import "server-only";
import { ProviderError } from "./errors";
import type { Provider } from "./types";

const BASE = "https://api.groq.com/openai/v1";

// Groq uses the OpenAI-style API, so plain fetch is enough (no SDK needed).
export const groq: Provider = {
  name: "groq",
  supportsAudio: false,
  enabled: () => Boolean(process.env.GROQ_API_KEY),
  models: () => [process.env.GROQ_MODEL || "openai/gpt-oss-120b"],

  async generate(req, model) {
    const system = `${req.system}

Reply with ONLY a JSON object (no markdown, no extra text) that matches this JSON Schema:
${JSON.stringify(req.schema)}`;

    const res = await call(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: req.temperature ?? 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: req.text },
        ],
      }),
    });
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  },
};

/** Speech-to-text with Groq's Whisper. The prompt nudges it to keep filler words. */
export async function groqTranscribe(audio: Blob, filename: string): Promise<string> {
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", process.env.GROQ_STT_MODEL || "whisper-large-v3-turbo");
  form.append("language", "en");
  form.append("response_format", "json");
  form.append("prompt", "Umm, so, basically, I mean, like, actually, you know, uh, the thing is...");

  const res = await call(`${BASE}/audio/transcriptions`, { method: "POST", body: form });
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}

async function call(url: string, init: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      signal: AbortSignal.timeout(45_000),
    });
  } catch (err) {
    throw new ProviderError("groq", undefined, err instanceof Error ? err.message : String(err));
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError("groq", res.status, body.slice(0, 500));
  }
  return res;
}
