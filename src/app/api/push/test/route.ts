import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sendPush } from "@/lib/push";

const SubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = SubscriptionSchema.safeParse(body?.subscription);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
  }

  try {
    await sendPush(parsed.data, {
      title: "Galti reminder is ready",
      body: "You'll get your daily 2-min nudge at 1:45 PM IST.",
      url: "/speak",
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not send test notification.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
