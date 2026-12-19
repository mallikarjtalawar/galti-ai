import { NextResponse } from "next/server";
import { getVapidConfig, parseSubscriptions } from "@/lib/push";

export async function GET() {
  const { enabled, publicKey } = getVapidConfig();
  return NextResponse.json({
    enabled,
    publicKey: enabled ? publicKey : null,
    configured: parseSubscriptions().length > 0,
  });
}
