import { NextResponse, type NextRequest } from "next/server";
import { dailyWords } from "@/lib/ai/words";
import { isMock, limited } from "@/lib/api";
import { WordsRequestSchema, fallbackFor, themeFor } from "@/lib/words";

/** POST { day, exclude[] } → today's 5 words. The browser calls this once a day and keeps the answer. */
export async function POST(request: NextRequest) {
  const tooFast = limited(request, "words");
  if (tooFast) return tooFast;

  const parsed = WordsRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { day, exclude } = parsed.data;

  if (isMock()) {
    return NextResponse.json({ day, theme: themeFor(day), words: fallbackFor(day, exclude), source: "fallback" });
  }
  return NextResponse.json(await dailyWords(day, exclude));
}
