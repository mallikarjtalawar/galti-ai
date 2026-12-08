# galti.

Write it your way. Learn from every galti.

Paste a message, email or sentence and get it corrected, with a simple reason for every change.
Every mistake is saved on your device, so you can see which ones you keep repeating.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then paste your Gemini key into .env.local
npm run dev
```

Open http://localhost:3000.

- Get a free Gemini API key at https://aistudio.google.com/apikey
- Optional backup: a free Groq key at https://console.groq.com/keys. When Gemini is busy,
  the app automatically tries Gemini Flash-Lite, then Groq.
- No key yet, or every AI is busy? Set `AI_MOCK=1` in `.env.local` to use fake results.
- Note: on Gemini's free tier, Google may use your prompts to improve its products.
  Don't paste confidential work messages.

## How it works

| Part | Where |
| --- | --- |
| Fix screen (English + Hinglish modes) | `src/app/page.tsx` |
| Tone switch (casual / polite / formal) | `src/components/ToneSwitch.tsx`, `src/app/api/rewrite/route.ts` |
| Speaking practice | `src/app/speak/page.tsx`, `src/app/api/speak/route.ts`, `src/lib/ai/speak.ts` |
| Filler-word counter | `src/lib/fillers.ts` |
| Daily words (AI, fetched once a day per device, never repeats) | `src/app/words/page.tsx`, `src/lib/words.ts`, `src/lib/ai/words.ts`, `src/app/api/words/route.ts` |
| Weekly report | `src/lib/report.ts`, `src/components/WeeklyReport.tsx` |
| History | `src/app/history/page.tsx` |
| My Galtis (mistake stats) | `src/app/mistakes/page.tsx` |
| Practice quiz (from your own mistakes) | `src/app/practice/page.tsx`, `src/lib/quiz.ts` |
| Daily streak | `src/lib/streak.ts`, `src/components/StreakBadge.tsx` |
| API route (validation, rate limit, mock mode) | `src/app/api/check/route.ts` |
| Provider fallback (retry → next model → next provider) | `src/lib/ai/run.ts` |
| Prompts for fix / Hinglish / tone / speaking | `src/lib/prompt.ts` |
| Gemini / Groq providers | `src/lib/ai/gemini.ts`, `src/lib/ai/groq.ts` |
| The prompt | `src/lib/prompt.ts` |
| Result shape + mistake categories (Zod) | `src/lib/schema.ts` |
| Browser storage (IndexedDB via Dexie) | `src/lib/db.ts` |
| Word-level diff for highlighting | `src/lib/diff.ts` |

Flow: text → `POST /api/check` → Gemini returns JSON (`corrected`, `changes[]`, `tip`) matching
the Zod schema → validated on the server → shown with highlights → saved to IndexedDB →
counted on the My Galtis screen.

The API key stays on the server. History and mistakes never leave your browser.

Speaking practice: Gemini listens to the recording directly. If Gemini is busy, Groq's Whisper
transcribes it and a text model gives the feedback. The "Listen" button uses your browser's
built-in voice, so it costs nothing.

## Passcode lock

Set `APP_PASSCODE` (in `.env.local` or on Vercel) to lock the whole app, pages and API,
behind a passcode. The first visit shows an unlock screen; the browser then gets a secure,
httpOnly cookie for 30 days. Wrong guesses are limited to 5 per minute. Changing the passcode
logs every device out. Leave it empty locally and the app stays open. Code: `src/proxy.ts`,
`src/lib/auth.ts`, `src/app/unlock/page.tsx`, `src/app/api/unlock/route.ts`.

## Deploy (free)

1. Push this folder to a GitHub repo.
2. Import it on https://vercel.com.
3. Add `GEMINI_API_KEY`, `GROQ_API_KEY`, `AI_PROVIDERS` and `APP_PASSCODE` under
   Project → Settings → Environment Variables.
4. Deploy. On your phone, open the site and choose "Add to Home Screen" to install it.

## Roadmap

- ✅ Practice quiz from your own mistakes, streaks, weekly report
- ✅ Hinglish mode, tone switch (casual / polite / formal)
- ✅ 1-minute speaking practice with filler-word counter
- **Next:** Google login + cloud sync
- **Later:** browser extension, Android app via Capacitor
