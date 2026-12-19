import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/auth";
import { parseSubscriptions, sendPush } from "@/lib/push";
import { hrQuestionOfTheDay } from "@/lib/questions";

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (!secret) return false;
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return safeEqual(token, secret);
}

async function handle(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const subs = parseSubscriptions();
  if (subs.length === 0) {
    return NextResponse.json({ error: "PUSH_SUBSCRIPTION is empty." }, { status: 400 });
  }

  const question = hrQuestionOfTheDay();
  const payload = {
    title: "2-min Galti check-in",
    body: `Today's HR question: ${question}`,
    url: "/speak",
  };

  const results = await Promise.allSettled(subs.map((sub) => sendPush(sub, payload)));
  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.length - sent;

  return NextResponse.json({ ok: sent > 0, sent, failed });
}

export async function POST(request: NextRequest) {
  return handle(request);
}

export async function GET(request: NextRequest) {
  return handle(request);
}
