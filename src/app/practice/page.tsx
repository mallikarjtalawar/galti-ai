"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, savePracticeAnswer, type MistakeRecord } from "@/lib/db";
import { BLANK, buildQuiz, type QuizQuestion } from "@/lib/quiz";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/schema";
import { StreakBadge } from "@/components/StreakBadge";
import { PageHeader } from "@/components/PageHeader";
import { CloseIcon } from "@/components/Icons";
import { WordDrill, buildWordQuiz } from "@/components/WordDrill";

type Answer = { choice: string; correct: boolean };

/** Which mistakes a round is built from. Empty = all of them. */
interface Filter {
  type?: Category;
  check?: number;
  ids?: number[];
  label?: string;
}

/** Reads ?type=tense or ?check=12 from the address bar (links from Progress, Fix and History). */
function filterFromUrl(): Filter {
  const q = new URLSearchParams(window.location.search);
  const type = q.get("type");
  const check = Number(q.get("check"));
  if (type && (CATEGORIES as readonly string[]).includes(type)) {
    return { type: type as Category, label: CATEGORY_LABELS[type as Category] };
  }
  if (check) return { check, label: "That message" };
  return {};
}

function applyFilter(mistakes: MistakeRecord[], f: Filter) {
  if (f.ids) return mistakes.filter((m) => f.ids!.includes(m.id!));
  if (f.type) return mistakes.filter((m) => m.category === f.type);
  if (f.check) return mistakes.filter((m) => m.checkId === f.check);
  return mistakes;
}

export default function PracticePage() {
  const mistakeCount = useLiveQuery(() => db.mistakes.count(), []);
  const savedWords = useLiveQuery(() => db.words.where("status").equals("saved").count(), []);
  const [wordQuiz, setWordQuiz] = useState<ReturnType<typeof buildWordQuiz> | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [filter, setFilter] = useState<Filter>({});
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [starting, setStarting] = useState(false);
  const [empty, setEmpty] = useState(false);

  const start = useCallback(async (f: Filter = {}) => {
    setStarting(true);
    const [mistakes, checks, practice] = await Promise.all([
      db.mistakes.toArray(),
      db.checks.toArray(),
      db.practice.toArray(),
    ]);
    const q = buildQuiz(applyFilter(mistakes, f), checks, practice);
    setFilter(f);
    setEmpty(q.length === 0);
    setQuiz(q.length ? q : null);
    setIndex(0);
    setAnswers([]);
    setStarting(false);
    window.scrollTo({ top: 0 });
  }, []);

  const startWords = useCallback(async () => {
    const [marks, days] = await Promise.all([db.words.toArray(), db.dailyWords.toArray()]);
    const saved = marks.filter((m) => m.status === "saved");
    const others = [...marks.map((m) => m.data.word), ...days.flatMap((d) => d.words.map((w) => w.word))];
    const q = buildWordQuiz(saved, others);
    setWordQuiz(q.length ? q : null);
    window.scrollTo({ top: 0 });
  }, []);

  // Links like /practice?type=tense start a focused round straight away.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current) return;
    autoStarted.current = true;
    // Starting a round once from the URL (?words=1, ?type=tense, ?check=12).
    const f = filterFromUrl();
    const words = new URLSearchParams(window.location.search).get("words");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once on mount
    if (words) startWords();
    else if (f.label) start(f);
  }, [start, startWords]);

  async function choose(choice: string) {
    if (!quiz || answers[index]) return;
    const q = quiz[index];
    const correct = choice === q.answer;
    setAnswers((a) => {
      const next = [...a];
      next[index] = { choice, correct };
      return next;
    });
    await savePracticeAnswer(q.mistake.id!, correct);
  }

  if (wordQuiz) {
    return <WordDrill key={wordQuiz.map((q) => q.rec.key).join()} questions={wordQuiz} onExit={() => setWordQuiz(null)} onAgain={startWords} />;
  }

  const wordsCard = (
    <div className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center lg:p-6">
      <div className="flex-1">
        <p className="text-lg font-semibold">Saved words</p>
        <p className="text-sm text-muted">
          {savedWords
            ? `${savedWords} word${savedWords === 1 ? "" : "s"} you saved from Today's words.`
            : "Save words from Today's words and they'll be quizzed here."}
        </p>
      </div>
      {savedWords ? (
        <button onClick={startWords} className="btn-ink py-3">
          Practise words
        </button>
      ) : (
        <Link href="/words" className="btn-ghost py-3">
          See today&apos;s words
        </Link>
      )}
    </div>
  );

  // ---- Intro ----
  if (!quiz) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Practice">A quick drill made only from your own mistakes.</PageHeader>
        {mistakeCount === undefined ? null : mistakeCount === 0 ? (
          <div className="panel p-6 lg:p-8">
            <p className="text-xl font-bold tracking-tight">Your practice builds itself</p>
            <p className="mt-2 text-muted">
              Every mistake from Fix and Speak is saved here as a question. Check two or three messages and your first
              round is ready.
            </p>
            <ol className="mt-5 space-y-2 text-[15px]">
              <li>
                <span className="font-semibold">1.</span> Check a message on Fix
              </li>
              <li>
                <span className="font-semibold">2.</span> Come back here for a 1-minute round
              </li>
              <li>
                <span className="font-semibold">3.</span> The ones you miss come back until they stick
              </li>
            </ol>
            <Link href="/" className="btn-pen mt-6 px-6 py-3">
              Check a message
            </Link>
          </div>
        ) : null}
        {mistakeCount !== undefined && mistakeCount === 0 && <div className="mt-4">{wordsCard}</div>}
        {mistakeCount !== undefined && mistakeCount > 0 && (
          <div className="space-y-4">
            {empty && (
              <p className="rounded-2xl bg-sunken px-4 py-3 text-[15px] text-muted">
                Nothing left to practise for {filter.label?.toLowerCase() ?? "that"}. Here&apos;s a mixed round instead.
              </p>
            )}
            <div className="panel p-6 lg:p-8">
              <p className="text-2xl font-bold tracking-tight">5 questions, about 1 minute</p>
              <p className="mt-1 max-w-md text-muted">
                From your {mistakeCount} saved galti{mistakeCount === 1 ? "" : "s"}. The ones you miss come back more
                often until they stick.
              </p>
              <button onClick={() => start()} disabled={starting} className="btn-pen mt-6 px-7 py-3 text-base">
                Start practice
              </button>
            </div>
            {wordsCard}
            <StreakBadge />
          </div>
        )}
      </div>
    );
  }

  // ---- Finished ----
  if (index >= quiz.length) {
    const score = answers.filter((a) => a.correct).length;
    const wrong = quiz.filter((_, i) => !answers[i]?.correct);
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="panel rise p-8 text-center">
          {filter.label && <p className="text-sm font-semibold text-muted">{filter.label}</p>}
          <p className="font-hand text-7xl font-bold leading-none text-pen">
            {score}/{quiz.length}
          </p>
          <p className="mt-3 text-lg">
            {score === quiz.length
              ? "Perfect round. These galtis are history."
              : score >= quiz.length / 2
                ? "Good going. One more pass on the misses will lock them in."
                : "These are tricky. A second pass right now helps them stick."}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {wrong.length > 0 ? (
              <>
                <button
                  onClick={() => start({ ids: wrong.map((q) => q.mistake.id!), label: "The ones you missed" })}
                  className="btn-pen px-6 py-3 text-base"
                >
                  Practise the {wrong.length} I missed
                </button>
                <button onClick={() => start()} className="btn-ghost px-6 py-3 text-base">
                  New mixed round
                </button>
              </>
            ) : (
              <>
                <button onClick={() => start()} className="btn-pen px-6 py-3 text-base">
                  Another round
                </button>
                <Link href="/" className="btn-ghost px-6 py-3 text-base">
                  Check a message
                </Link>
              </>
            )}
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="panel divide-y divide-line">
            <p className="label px-5 pb-2 pt-4">Worth another look</p>
            {wrong.map((q) => (
              <div key={q.mistake.id} className="px-5 py-4">
                <span className="strike" style={{ animation: "none" }}>
                  {q.mistake.original}
                </span>{" "}
                <span className="handfix" style={{ animation: "none" }}>
                  {q.mistake.fixed}
                </span>
                <p className="mt-1 text-[15px] text-muted">{q.mistake.explanation}</p>
              </div>
            ))}
          </div>
        )}
        <StreakBadge />
      </div>
    );
  }

  // ---- Question ----
  const q = quiz[index];
  const answered = answers[index];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-4">
        <button
          onClick={() => setQuiz(null)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
          aria-label="Quit practice"
        >
          <CloseIcon />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
          <div
            className="h-full rounded-full bg-pen transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${((index + (answered ? 1 : 0)) / quiz.length) * 100}%` }}
          />
        </div>
        <span className="text-sm tabular-nums text-muted">
          {index + 1}/{quiz.length}
        </span>
      </div>

      <div key={index} className="rise">
        <p className="label">
          {filter.label && filter.label !== CATEGORY_LABELS[q.mistake.category] ? `${filter.label}, ` : ""}
          {CATEGORY_LABELS[q.mistake.category]}
        </p>
        <p className="mt-1 text-xl font-semibold">Which one fills the gap?</p>

        <div className="panel mt-4 px-5 py-5">
          <p className="text-lg leading-loose">
            {q.context
              ? q.context.split(BLANK).map((part, i, arr) => (
                  <span key={i}>
                    {part}
                    {i < arr.length - 1 &&
                      (answered ? (
                        <span className="handfix">{q.answer}</span>
                      ) : (
                        <span className="mx-1 inline-flex min-w-20 items-center justify-center rounded-lg border border-dashed border-pen/70 bg-pen-soft/50 px-2.5 py-0.5 font-mono text-sm font-semibold text-pen align-baseline">
                          ______
                        </span>
                      ))}
                  </span>
                ))
              : "Pick the correct English."}
          </p>
        </div>

        <div className="mt-4 grid gap-3">
          {q.options.map((opt) => {
            const isAnswer = opt === q.answer;
            const isChosen = answered?.choice === opt;
            let cls = "border-line bg-surface hover:border-ink/40";
            let anim = "";
            if (answered && isAnswer) {
              cls = "border-ok bg-ok-soft text-ok";
              anim = "pop";
            } else if (answered && isChosen) {
              cls = "border-line bg-sunken text-muted";
              anim = "shake";
            } else if (answered) cls = "border-line bg-surface opacity-40";
            return (
              <button
                key={opt}
                onClick={() => choose(opt)}
                disabled={!!answered}
                className={`${anim} flex min-h-14 items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-lg font-medium transition-colors active:scale-[0.99] ${cls}`}
              >
                <span className={answered && isChosen && !isAnswer ? "line-through decoration-pen decoration-2" : ""}>
                  {opt}
                </span>
                {answered && isAnswer && <span className="font-hand text-3xl leading-none">✓</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="rise mt-4 space-y-4">
            <div className={`rounded-2xl px-5 py-4 ${answered.correct ? "bg-ok-soft" : "bg-sunken"}`}>
              <p className={`font-semibold ${answered.correct ? "text-ok" : "text-ink"}`}>
                {answered.correct ? "Sahi! That's right." : `Not quite. It's “${q.answer}”.`}
              </p>
              <p className="mt-0.5 text-[15px]">{q.mistake.explanation}</p>
              {!answered.correct && (
                <p className="mt-1 text-sm text-muted">This one will come back in a later round.</p>
              )}
            </div>
            <button onClick={() => setIndex((i) => i + 1)} autoFocus className="btn-ink w-full py-3.5 text-base">
              {index + 1 < quiz.length ? "Next question" : "See my score"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
