"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SpeakResultView } from "@/components/SpeakResultView";
import { StreakBadge } from "@/components/StreakBadge";
import { TopicSheet } from "@/components/TopicSheet";
import { ContextPills } from "@/components/ContextPills";
import { ListIcon, MicIcon, PlayIcon, ShuffleIcon, StopIcon } from "@/components/Icons";
import { saveCheck } from "@/lib/db";
import { ALL_TOPICS, HR_QUESTIONS, TOPIC_GROUPS, hrQuestionOfTheDay, topicOfTheDay } from "@/lib/questions";
import type { ContextPreset, SpeakResult } from "@/lib/schema";
import { LEVEL_BARS, useRecorder } from "@/lib/use-recorder";

const MAX_SECONDS = 60;
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function SpeakPage() {
  // Picked after mount: "today" depends on the visitor's clock, so it can't be prerendered.
  const [topic, setTopic] = useState("");
  useEffect(() => {
    // A topic from History (?topic=...) wins; otherwise today's suggestion.
    const fromUrl = new URLSearchParams(window.location.search).get("topic")?.trim().slice(0, 200);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the clock/URL once on mount
    setTopic(fromUrl || topicOfTheDay());
  }, []);
  const group = TOPIC_GROUPS.find((g) => (g.topics as readonly string[]).includes(topic))?.name ?? "Your topic";

  const rec = useRecorder(MAX_SECONDS);
  const [speakMode, setSpeakMode] = useState<"topics" | "open" | "hr">("topics");
  const [context, setContext] = useState<ContextPreset>("general");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [speakingQuestion, setSpeakingQuestion] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(SpeakResult & { seconds: number }) | null>(null);
  const [savedCheckId, setSavedCheckId] = useState<number | null>(null);

  const busy = rec.state === "recording" || analyzing;

  function switchSpeakMode(next: "topics" | "open" | "hr") {
    if (busy || next === speakMode) return;
    setSpeakMode(next);
    if (next === "hr") {
      setContext("interview");
      changeTopic(hrQuestionOfTheDay());
    } else if (next === "open") {
      setContext("general");
      reset();
    } else {
      setContext("general");
      changeTopic(topicOfTheDay());
    }
  }

  function toggleHearQuestion() {
    if (!topic || typeof speechSynthesis === "undefined") return;
    if (speakingQuestion) {
      speechSynthesis.cancel();
      setSpeakingQuestion(false);
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(topic);
    u.lang = "en-IN";
    u.rate = 0.95;
    u.onend = () => setSpeakingQuestion(false);
    u.onerror = () => setSpeakingQuestion(false);
    setSpeakingQuestion(true);
    speechSynthesis.speak(u);
  }

  function changeTopic(t: string) {
    setTopic(t);
    reset();
  }

  function shuffle() {
    const pool = speakMode === "hr" ? HR_QUESTIONS : ALL_TOPICS;
    const others = pool.filter((t) => t !== topic);
    changeTopic(others[Math.floor(Math.random() * others.length)]);
  }

  function reset() {
    rec.reset();
    setResult(null);
    setError(null);
  }

  async function submit() {
    if (!rec.blob) return;
    if (rec.seconds < 3) {
      setError("That was very short. Try speaking for at least 15 to 20 seconds.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const activeQuestion =
        speakMode === "open" ? "Open free talk (the speaker chose their own topic)" : topic;
      const savedQuestion = speakMode === "open" ? "Free talk" : topic;
      const form = new FormData();
      const ext = rec.blob.type.includes("mp4") ? "mp4" : rec.blob.type.includes("ogg") ? "ogg" : "webm";
      form.append("audio", rec.blob, `answer.${ext}`);
      form.append("question", activeQuestion);
      form.append("context", context);
      form.append("hrRound", speakMode === "hr" ? "1" : "0");
      const res = await fetch("/api/speak", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      if (!data.transcript?.trim()) throw new Error("No speech was picked up. Move closer to the mic and try again.");
      setResult({ ...data, seconds: rec.seconds });
      if (window.matchMedia("(max-width: 1023px)").matches) {
        setTimeout(() => {
          document.getElementById("speak-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
      try {
        const id = await saveCheck(data.transcript, {
          corrected: data.corrected,
          changes: data.changes,
          tip: data.tip,
          source: "speak",
          question: savedQuestion,
          fillers: data.fillers,
          fluent: data.fluent,
          feedback: data.feedback,
        });
        setSavedCheckId(id);
      } catch (e) {
        console.error("Could not save", e);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,11fr)_minmax(0,10fr)] lg:gap-10">
      {/* ---------------- Stage: topic + recorder ---------------- */}
      <div className="space-y-4 lg:sticky lg:top-10 lg:self-start">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight lg:text-4xl">Speak</h1>
            <p className="mt-1 text-[15px] text-muted">
              {speakMode === "hr"
                ? "Practise HR round questions out loud and handle follow-ups."
                : speakMode === "open"
                  ? "Speak about anything on your mind for up to a minute."
                  : "Talk for up to a minute. Get feedback on how you said it."}
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-3 rounded-2xl bg-sunken p-1">
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-xl bg-raised shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `translateX(${speakMode === "topics" ? 0 : speakMode === "open" ? 100 : 200}%)`,
            }}
          />
          {(
            [
              ["topics", "Topics"],
              ["open", "Free talk"],
              ["hr", "HR Round"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => switchSpeakMode(id)}
              aria-pressed={speakMode === id}
              className={`relative rounded-xl px-2 py-2 text-sm font-semibold transition-colors ${
                speakMode === id ? "text-ink" : "text-muted hover:text-ink"
              } disabled:pointer-events-none`}
            >
              {label}
            </button>
          ))}
        </div>

        {speakMode !== "hr" && <ContextPills value={context} onChange={setContext} disabled={busy} />}

        <section className="panel overflow-hidden">
          {/* Topic */}
          <div className="p-5 pb-4 lg:p-7 lg:pb-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-pen-soft px-3 py-1 text-xs font-semibold text-pen">
                {speakMode === "hr" ? "HR Round" : speakMode === "open" ? "Free talk" : group}
              </span>
              {speakMode !== "open" && (
                <div className={`flex gap-1 transition-opacity ${busy ? "pointer-events-none opacity-30" : ""}`}>
                  <button
                    onClick={shuffle}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted transition-colors hover:bg-sunken hover:text-ink"
                    aria-label="Random topic"
                  >
                    <ShuffleIcon /> <span className="hidden sm:inline">Shuffle</span>
                  </button>
                  {speakMode === "topics" && (
                    <button
                      onClick={() => setSheetOpen(true)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-sunken px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-line"
                    >
                      <ListIcon /> Topics
                    </button>
                  )}
                </div>
              )}
            </div>
            <p
              key={speakMode === "open" ? "open" : topic}
              className="rise mt-4 min-h-[4.5rem] text-2xl font-bold leading-snug tracking-tight lg:min-h-24 lg:text-[1.9rem]"
            >
              {speakMode === "open" ? "Talk about anything you want." : topic}
            </p>
            {speakMode === "open" && (
              <p className="mt-2 text-sm text-muted">
                Your day, an update for your team, a movie, or an idea. Hit record and speak naturally.
              </p>
            )}
            {speakMode === "hr" && (
              <button
                type="button"
                onClick={toggleHearQuestion}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sunken px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-line"
              >
                <PlayIcon />
                {speakingQuestion ? "Stop" : "Hear question"}
              </button>
            )}
          </div>

          {/* Recorder */}
          <div className="border-t border-line bg-sunken/40 px-5 pb-6 pt-5 lg:px-7 lg:pb-8">
            <Waveform levels={rec.levels} active={rec.state === "recording"} thinking={analyzing} />

            {rec.state === "idle" && !result && (
              <div className="mt-5 flex flex-col items-center gap-3">
                <button
                  onClick={rec.start}
                  aria-label="Start recording"
                  className="group relative flex h-20 w-20 items-center justify-center rounded-full bg-pen text-white shadow-[0_12px_32px_-10px_var(--pen)] transition-transform hover:scale-105 active:scale-95"
                >
                  <span className="ring absolute inset-0 rounded-full bg-pen opacity-0 group-hover:opacity-100" />
                  <MicIcon width={32} height={32} className="relative" />
                </button>
                <p className="text-sm text-muted">Tap and start talking. Aim for 30 to 60 seconds.</p>
              </div>
            )}

            {rec.state === "recording" && (
              <div className="mt-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-3xl font-bold tabular-nums">{fmtTime(rec.seconds)}</p>
                  <p className="text-sm text-muted">
                    {MAX_SECONDS - rec.seconds <= 10 ? `Stops in ${MAX_SECONDS - rec.seconds}s` : `of ${fmtTime(MAX_SECONDS)}`}
                  </p>
                </div>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-pen transition-[width] duration-300 ease-linear"
                    style={{ width: `${(rec.seconds / MAX_SECONDS) * 100}%` }}
                  />
                </div>
                <button onClick={rec.stop} className="btn-ink gap-2 px-5 py-3">
                  <StopIcon width={16} height={16} className="text-pen" /> Done
                </button>
              </div>
            )}

            {(rec.state === "recording" || (rec.state === "recorded" && !result)) && (
              <ol className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted sm:text-sm" aria-label="Answer guide">
                {["Main point", "One example", "Wrap up"].map((step, i) => (
                  <li key={step} className="flex items-center gap-1.5">
                    {i > 0 && <span aria-hidden>→</span>}
                    <span className="whitespace-nowrap rounded-full bg-surface px-2 py-1 font-medium">{step}</span>
                  </li>
                ))}
              </ol>
            )}

            {rec.state === "recorded" && rec.url && !result && (
              <div className="rise mt-5 space-y-4">
                <audio src={rec.url} controls className="h-10 w-full" />
                <div className="flex gap-3">
                  <button onClick={reset} disabled={analyzing} className="btn-ghost flex-1 py-3">
                    Record again
                  </button>
                  <button onClick={submit} disabled={analyzing} className="btn-pen flex-[2] py-3 text-base">
                    {analyzing && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                    {analyzing ? "Listening to you…" : "Get feedback"}
                  </button>
                </div>
              </div>
            )}

            {result && (
              <div className="mt-5 flex gap-3">
                <button onClick={reset} className="btn-pen flex-1 py-3">
                  Answer again
                </button>
                <button onClick={() => setSheetOpen(true)} className="btn-ghost flex-1 py-3">
                  Pick a new topic
                </button>
              </div>
            )}

            {rec.error && <p className="mt-4 text-center text-sm text-pen">{rec.error}</p>}
          </div>
        </section>

        {!result && rec.state === "idle" && <AnswerGuide className="lg:hidden" />}
      </div>

      {/* ---------------- Feedback ---------------- */}
      <div id="speak-result" className="scroll-mt-20 space-y-4">
        {error && (
          <p role="alert" className="shake rounded-2xl border border-pen/30 bg-pen-soft p-4 text-[15px] text-pen">
            {error}
          </p>
        )}
        {analyzing && (
          <div className="panel space-y-3 p-6" aria-hidden>
            <div className="grid grid-cols-3 gap-3">
              <div className="loading-line h-16 rounded-2xl" />
              <div className="loading-line h-16 rounded-2xl" />
              <div className="loading-line h-16 rounded-2xl" />
            </div>
            <div className="loading-line h-5 w-10/12 rounded-full" />
            <div className="loading-line h-5 w-8/12 rounded-full" />
          </div>
        )}
        {result ? (
          <>
            <SpeakResultView
              {...result}
              onAnswerFollowUp={(q) => {
                changeTopic(q);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
            <div className="panel p-5">
              <p className="font-semibold">What next?</p>
              <p className="text-sm text-muted">
                Say it again using the fluent version. A second try is where most of the improvement happens.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={() => {
                    reset();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="btn-pen py-3"
                >
                  Answer this topic again
                </button>
                {result.changes.length > 0 && (
                  <Link href={savedCheckId ? `/practice?check=${savedCheckId}` : "/practice"} className="btn-ghost py-3">
                    Practise these {result.changes.length} galtis
                  </Link>
                )}
                <button
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    setSheetOpen(true);
                  }}
                  className="btn-ghost py-3"
                >
                  Pick a new topic
                </button>
              </div>
            </div>
            <StreakBadge />
          </>
        ) : (
          !analyzing && <AnswerGuide className="hidden lg:block" />
        )}
      </div>

      <TopicSheet key={String(sheetOpen)} open={sheetOpen} value={topic} onPick={changeTopic} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

/** Live bars while recording; a calm resting line otherwise. */
function Waveform({ levels, active, thinking }: { levels: number[]; active: boolean; thinking: boolean }) {
  return (
    <div className="flex h-14 items-center justify-center gap-[3px]" aria-hidden>
      {Array.from({ length: LEVEL_BARS }, (_, i) => {
        // A calm, fixed "voice" shape when not recording; live loudness while recording.
        const resting = 0.14 + 0.3 * Math.abs(Math.sin(i * 0.45)) * Math.abs(Math.cos(i * 0.17));
        const v = active ? Math.max(0.1, Math.min(1, 0.1 + (levels[i] ?? 0) * 1.4)) : resting;
        return (
          <span
            key={i}
            className={`w-1.5 rounded-full transition-[height,background-color] duration-150 ease-out ${
              active ? "bg-pen" : thinking ? "animate-pulse bg-pen/50" : "bg-line"
            }`}
            style={{ height: `${Math.round(v * 100)}%`, animationDelay: thinking ? `${i * 40}ms` : undefined }}
          />
        );
      })}
    </div>
  );
}

const STEPS = [
  { title: "Say your main point", body: "Answer the question in your first sentence." },
  { title: "Give one example", body: "A real situation, a number, or a short story." },
  { title: "Wrap it up", body: "Repeat your point in one line, then stop." },
];

function AnswerGuide({ className = "" }: { className?: string }) {
  return (
    <section className={`panel p-5 lg:p-7 ${className}`}>
      <p className="text-lg font-semibold">A simple way to answer</p>
      <p className="text-sm text-muted">Three steps keep you clear and cut filler words.</p>
      <ol className="mt-5 space-y-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pen-soft font-hand text-xl font-bold text-pen">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="text-[15px] text-muted">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 rounded-2xl bg-sunken/70 px-4 py-3 text-sm text-muted">
        When you feel an &ldquo;umm&rdquo; coming, pause instead. A short silence sounds more confident than a filler.
      </p>
    </section>
  );
}
