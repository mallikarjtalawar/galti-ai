import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, AUTH_MAX_AGE, expectedToken, passcodeEnabled, safeEqual } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const MAX_TRIES_PER_MINUTE = 5;
const tries = new Map<string, number[]>();

export async function POST(request: NextRequest) {
  if (!passcodeEnabled()) return NextResponse.json({ ok: true });

  // Slow down guessing: 5 tries per minute per visitor (on top of the general limiter).
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (tries.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= MAX_TRIES_PER_MINUTE || !rateLimit(`unlock:${ip}`).ok) {
    return NextResponse.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });
  }
  recent.push(now);
  tries.set(ip, recent);

  const body = (await request.json().catch(() => null)) as { passcode?: unknown } | null;
  const passcode = typeof body?.passcode === "string" ? body.passcode : "";

  if (!safeEqual(passcode, process.env.APP_PASSCODE ?? "")) {
    return NextResponse.json({ error: "That passcode isn't right." }, { status: 401 });
  }

  tries.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await expectedToken(), {
    httpOnly: true, // page scripts can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only when deployed
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_MAX_AGE,
  });
  return res;
}

/** Lock this device again. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(AUTH_COOKIE);
  return res;
}
