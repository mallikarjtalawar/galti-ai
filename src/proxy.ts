import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, expectedToken, passcodeEnabled, safeEqual } from "@/lib/auth";

/** Runs before every page and API request: blocks everything until the passcode is entered. */
export async function proxy(request: NextRequest) {
  if (!passcodeEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname === "/unlock" || pathname === "/api/unlock" || pathname === "/api/push/send") return NextResponse.next();

  const cookie = request.cookies.get(AUTH_COOKIE)?.value ?? "";
  if (cookie && safeEqual(cookie, await expectedToken())) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Locked. Enter the passcode first." }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/unlock";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next.js internals and public files (icons, manifest, service worker).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon-|apple-touch-icon|manifest.webmanifest|sw\\.js).*)"],
};
