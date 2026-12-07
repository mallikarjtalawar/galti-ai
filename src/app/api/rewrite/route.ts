import { NextResponse, type NextRequest } from "next/server";
import { RewriteRequestSchema } from "@/lib/schema";
import { rewriteTone } from "@/lib/ai/check";
import { errorResponse, isMock, limited } from "@/lib/api";

export async function POST(request: NextRequest) {
  const tooFast = limited(request, "rewrite");
  if (tooFast) return tooFast;

  const parsed = RewriteRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { text, tone } = parsed.data;

  if (isMock()) {
    const mock = {
      casual: `Hey! ${text}`,
      polite: `Hi, hope you're doing well. ${text} Thanks a lot!`,
      formal: `Dear team, ${text} Kind regards.`,
    };
    return NextResponse.json({ rewritten: `(Mock) ${mock[tone]}` });
  }

  try {
    return NextResponse.json(await rewriteTone(text, tone));
  } catch (err) {
    return errorResponse(err);
  }
}
