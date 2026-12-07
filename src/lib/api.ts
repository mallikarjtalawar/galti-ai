import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { CheckError } from "./ai/errors";
import { rateLimit } from "./rate-limit";

export const isMock = () => process.env.AI_MOCK === "1" || process.env.GEMINI_MOCK === "1";

/** Returns a 429 response if this visitor is going too fast, otherwise null. */
export function limited(request: NextRequest, bucket: string): NextResponse | null {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit(`${bucket}:${ip}`);
  if (limit.ok) return null;
  return NextResponse.json(
    { error: `Slow down a little — try again in ${limit.retryAfter}s.` },
    { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
  );
}

export function errorResponse(err: unknown) {
  if (err instanceof CheckError) {
    const status = { quota: 429, busy: 503, no_provider: 500, bad_output: 502, upstream: 502 }[err.code];
    return NextResponse.json({ error: err.message }, { status });
  }
  console.error(err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
