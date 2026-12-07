import "server-only";
import { GoogleGenAI } from "@google/genai";
import { ProviderError } from "./errors";
import type { Provider } from "./types";

let client: GoogleGenAI | null = null;

export const gemini: Provider = {
  name: "gemini",
  supportsAudio: true,
  enabled: () => Boolean(process.env.GEMINI_API_KEY),
  models: () => {
    const main = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const fallback = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";
    return fallback && fallback !== main ? [main, fallback] : [main];
  },

  async generate(req, model) {
    client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const parts: ({ text: string } | { inlineData: { data: string; mimeType: string } })[] = [];
    if (req.audio) parts.push({ inlineData: req.audio });
    parts.push({ text: req.text });

    try {
      const response = await client.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: req.system,
          responseMimeType: "application/json",
          responseJsonSchema: req.schema,
          temperature: req.temperature ?? 0.2,
          // We handle retries and fallbacks ourselves (see run.ts). The SDK's own default
          // retries up to 5 times with growing delays, which made busy moments very slow.
          httpOptions: { retryOptions: { attempts: 1 } },
          abortSignal: AbortSignal.timeout(req.audio ? 30_000 : 20_000),
        },
      });
      return response.text ?? "";
    } catch (err) {
      const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      // Treat a timeout like "busy" so we move on to the next model/provider.
      const status = timedOut ? 504 : (err as { status?: number }).status;
      throw new ProviderError("gemini", status, err instanceof Error ? err.message : String(err));
    }
  },
};
