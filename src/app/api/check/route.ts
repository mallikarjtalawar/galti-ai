import { NextResponse, type NextRequest } from "next/server";
import { CheckRequestSchema, type CheckResult } from "@/lib/schema";
import { checkEnglish } from "@/lib/ai/check";
import { errorResponse, isMock, limited } from "@/lib/api";

export async function POST(request: NextRequest) {
  const tooFast = limited(request, "check");
  if (tooFast) return tooFast;

  const parsed = CheckRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid text." }, { status: 400 });
  }
  const { text, mode, context } = parsed.data;

  // Work on the UI without calling any AI: set AI_MOCK=1 in .env.local
  if (isMock()) return NextResponse.json(mode === "hinglish" ? mockHinglish(text) : mockResult(text));

  try {
    return NextResponse.json(await checkEnglish(text, mode, context));
  } catch (err) {
    return errorResponse(err);
  }
}

function mockResult(text: string): CheckResult {
  const rules: [RegExp, string, CheckResult["changes"][number]][] = [
    [/\bdo the needful\b/i, "take care of this", { original: "do the needful", fixed: "take care of this", category: "indianism", explanation: "Outside India this phrase sounds old-fashioned and unclear; say what you need." }],
    [/\brevert back\b/i, "reply", { original: "revert back", fixed: "reply", category: "indianism", explanation: "'Revert' means go back to an earlier state; for answering, just say 'reply'." }],
    [/\bI am having\b/i, "I have", { original: "I am having", fixed: "I have", category: "tense", explanation: "For owning something or having a doubt, use 'I have', not 'I am having'." }],
    [/\bI have completed\b/i, "I completed", { original: "I have completed", fixed: "I completed", category: "tense", explanation: "With 'yesterday' or a finished time, use the simple past: 'I completed'." }],
    [/\bin main branch\b/i, "to the main branch", { original: "in main branch", fixed: "to the main branch", category: "preposition", explanation: "You push code 'to' a branch, and it needs 'the'." }],
  ];
  let corrected = text;
  const changes: CheckResult["changes"] = [];
  for (const [re, fix, change] of rules) {
    if (re.test(corrected)) {
      corrected = corrected.replace(re, fix);
      changes.push(change);
    }
  }
  return { corrected, changes, tip: changes.length ? "(Mock) Keep it simple and direct." : "(Mock) Looks good!" };
}

function mockHinglish(text: string): CheckResult {
  const corrected = text
    .replace(/kal tak ho jayega/i, "it will be done by tomorrow")
    .replace(/thoda delay hua/i, "there was a slight delay");
  const changes: CheckResult["changes"] = [];
  if (/kal tak ho jayega/i.test(text))
    changes.push({ original: "kal tak ho jayega", fixed: "it will be done by tomorrow", category: "hinglish", explanation: "'Kal tak' means 'by tomorrow'; 'ho jayega' means 'will be done'." });
  if (/thoda delay hua/i.test(text))
    changes.push({ original: "thoda delay hua", fixed: "there was a slight delay", category: "hinglish", explanation: "'Thoda' means 'a little'; 'a slight delay' sounds natural in English." });
  return { corrected, changes, tip: "(Mock) 'By tomorrow' is a useful phrase for deadlines." };
}
