"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, savePracticeAnswer } from "@/lib/db";
import { BLANK, buildQuiz, type QuizQuestion } from "@/lib/quiz";
import { CATEGORY_LABELS } from "@/lib/schema";
import { StreakBadge } from "@/components/StreakBadge";
import { PageHeader } from "@/components/PageHeader";
import { CloseIcon } from "@/components/Icons";

type Answer = { choice: string; correct: boolean };

export default function PracticePage() {
  const mistakeCount = useLiveQuery(() => db.mistakes.count(), []);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [starting, setStarting] = useState(false);

  async function start() {
    setStarting(true);
    const [mistakes, checks, practice] = await Promise.all([
      db.mistakes.toArray(),
      db.checks.toArray(),
      db.practice.toArray(),
    ]);
    setQuiz(buildQuiz(mistakes, checks, practice));
    setIndex(0);
    setAnswers([]);
    setStarting(false);
  }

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

  // ---- Intro ----
  if (!quiz) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Practice">A quick drill made only from your own mistakes.</PageHeader>
        {mistakeCount === undefined ? null : mistakeCount === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-line p-8 text-center">
            <p className="text-lg font-semibold">Nothing to practise yet</p>
            <p className="mt-1 text-muted">Check a few messages first. Every galti becomes a question here.</p>
            <Link href="/" className="btn-pen mt-5">
              Check a message
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="panel p-6 lg:p-8">
              <p className="text-2xl font-bold tracking-tight">5 questions, about 1 minute</p>
              <p className="mt-1 max-w-md text-muted">
                From your {mistakeCount} saved galti{mistakeCount === 1 ? "" : "s"}. The ones you miss come back more
                often until they stick.
              </p>
              <button onClick={start} disabled={starting} className="btn-pen mt-6 px-7 py-3 text-base">
                Start practice
              </button>
            </div>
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
          <p className="font-hand text-7xl font-bold leading-none text-pen">
            {score}/{quiz.length}
          </p>
          <p className="mt-3 text-lg">
            {score === quiz.length
              ? "Perfect round. These galtis are history."
              : score >= quiz.length / 2
                ? "Good going. The misses will come back next time."
                : "Tough round. That's exactly how these stick."}
          </p>
        </div>
        {wrong.length > 0 && (
          <div className="panel divide-y divide-line">
            <p className="label px-5 pb-2 pt-4">Remember these</p>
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
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button onClick={start} className="btn-pen px-6 py-3">
            Practise again
          </button>
          <Link href="/" className="btn-ghost px-6 py-3">
            Check a message
          </Link>
        </div>
      </div>
    );
  }

  // ---- Question ----
  const q = quiz[index];
  const answered = answers[index];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-4">
        <button onClick={() => setQuiz(null)} className="rounded-full p-2 text-muted hover:bg-sunken hover:text-ink" aria-label="Quit practice">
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
        <p className="label">{CATEGORY_LABELS[q.mistake.category]}</p>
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
                        <span className="mx-1 inline-block w-20 border-b-2 border-pen align-baseline" />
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
              cls = "border-pen bg-pen-soft text-pen";
              anim = "shake";
            } else if (answered) cls = "border-line bg-surface opacity-40";
            return (
              <button
                key={opt}
                onClick={() => choose(opt)}
                disabled={!!answered}
                className={`${anim} flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-lg font-medium transition-colors active:scale-[0.99] ${cls}`}
              >
                <span className={answered && isChosen && !isAnswer ? "line-through decoration-2" : ""}>{opt}</span>
                {answered && isAnswer && <span className="font-hand text-3xl leading-none">✓</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="rise mt-4 space-y-4">
            <div className={`rounded-2xl px-5 py-4 ${answered.correct ? "bg-ok-soft" : "bg-pen-soft"}`}>
              <p className={`font-semibold ${answered.correct ? "text-ok" : "text-pen"}`}>
                {answered.correct ? "Sahi!" : "Galti!"}
              </p>
              <p className="mt-0.5 text-[15px]">{q.mistake.explanation}</p>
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
