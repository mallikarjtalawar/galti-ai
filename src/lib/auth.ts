/**
 * Simple passcode lock. If APP_PASSCODE is not set, the app is open (handy for local dev).
 *
 * The cookie holds an HMAC of the passcode, never the passcode itself.
 * Changing APP_PASSCODE changes the expected cookie, which logs every device out.
 */
export const AUTH_COOKIE = "galti_auth";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function passcodeEnabled() {
  return Boolean(process.env.APP_PASSCODE);
}

/** The cookie value a browser must present: HMAC-SHA256(passcode, fixed label). */
export async function expectedToken(): Promise<string> {
  const passcode = process.env.APP_PASSCODE ?? "";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(passcode), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("galti-auth-v1"));
  return Buffer.from(sig).toString("base64url");
}

/** Constant-time string comparison, so response timing doesn't leak how close a guess was. */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
