"use client";

import { useState } from "react";
import Link from "next/link";
import { saveWordAnswer, type WordRecord } from "@/lib/db";
import { CloseIcon } from "./Icons";

interface Question {
  rec: WordRecord;
  prompt: string; // sentence with ____ or a meaning
  kind: "gap" | "meaning";
  options: string[];
}

const BLANK = "____";

/** Builds up to 5 questions from saved words, weakest first, with up to 4 choices each. */
export function buildWordQuiz(saved: WordRecord[], others: string[], random = Math.random): Question[] {
  const pool = [...saved].sort((a, b) => a.right - a.wrong - (b.right - b.wrong) + (random() - 0.5) * 0.8).slice(0, 5);
  const allWords = [...new Set([...saved.map((s) => s.data.word), ...others])];
  return pool.map((rec) => {
    const w = rec.data.word;
    const i = rec.data.example.toLowerCase().indexOf(w.toLowerCase());
    const seen = new Set([w.toLowerCase().trim()]);
    const distractors: string[] = [];
    if (rec.data.dontSay && !seen.has(rec.data.dontSay.toLowerCase().trim())) {
      seen.add(rec.data.dontSay.toLowerCase().trim());
      distractors.push(rec.data.dontSay);
    }
    const candidates = shuffle(
      allWords.filter((x) => !seen.has(x.toLowerCase().trim())),
      random,
    );
    for (const c of candidates) {
      if (distractors.length >= 3) break;
      seen.add(c.toLowerCase().trim());
      distractors.push(c);
    }
    if (distractors.length === 0) distractors.push("none of these");
    const options = shuffle([w, ...distractors], random);
    return i >= 0
      ? { rec, kind: "gap", options, prompt: rec.data.example.slice(0, i) + BLANK + rec.data.example.slice(i + w.length) }
      : { rec, kind: "meaning", options, prompt: rec.data.meaning };
  });
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function WordDrill({ questions, onExit, onAgain }: { questions: Question[]; onExit: () => void; onAgain: () => void }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ choice: string; correct: boolean }[]>([]);

  if (index >= questions.length) {
    const score = answers.filter((a) => a.correct).length;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="panel rise p-8 text-center">
          <p className="text-sm font-semibold text-muted">Saved words</p>
          <p className="font-hand text-7xl font-bold leading-none text-ballpoint">
            {score}/{questions.length}
          </p>
          <p className="mt-3 text-lg">
            {score === questions.length ? "Every word landed. Try using one today." : "Missed words come back next round."}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button onClick={onAgain} className="btn-pen px-6 py-3 text-base">
              Another round
            </button>
            <Link href="/words" className="btn-ghost px-6 py-3 text-base">
              Today&apos;s words
            </Link>
            <button onClick={onExit} className="btn-ghost px-6 py-3 text-base">
              Back to Practice
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const answered = answers[index];
  const answer = q.rec.data.word;

  async function choose(choice: string) {
    if (answered) return;
    const correct = choice === answer;
    setAnswers((a) => {
      const next = [...a];
      next[index] = { choice, correct };
      return next;
    });
    await saveWordAnswer(q.rec.key, correct);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-4">
        <button
          onClick={onExit}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
          aria-label="Quit"
        >
          <CloseIcon />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
          <div
            className="h-full rounded-full bg-ballpoint transition-[width] duration-500"
            style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>
        <span className="text-sm tabular-nums text-muted">
          {index + 1}/{questions.length}
        </span>
      </div>

      <div key={index} className="rise">
        <p className="label">Saved words</p>
        <p className="mt-1 text-xl font-semibold">{q.kind === "gap" ? "Which one fits best?" : "Which word means this?"}</p>
        <div className="panel mt-4 px-5 py-5">
          <p className="text-lg leading-loose">
            {q.kind === "gap"
              ? q.prompt.split(BLANK).map((part, i, arr) => (
                  <span key={i}>
                    {part}
                    {i < arr.length - 1 &&
                      (answered ? (
                        <span className="font-semibold text-ballpoint">{answer}</span>
                      ) : (
                        <span className="mx-1 inline-flex min-w-20 items-center justify-center rounded-lg border border-dashed border-ballpoint/70 bg-ballpoint/10 px-2.5 py-0.5 font-mono text-sm font-semibold text-ballpoint align-baseline">
                          ______
                        </span>
                      ))}
                  </span>
                ))
              : q.prompt}
          </p>
        </div>

        <div className="mt-4 grid gap-3">
          {q.options.map((opt) => {
            const isAnswer = opt === answer;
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
                className={`${anim} flex min-h-14 items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-lg font-medium transition-colors ${cls}`}
              >
                <span className={answered && isChosen && !isAnswer ? "line-through decoration-2" : ""}>{opt}</span>
                {answered && isAnswer && <span className="font-hand text-3xl leading-none">✓</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="rise mt-4 space-y-4">
            <div className={`rounded-2xl px-5 py-4 ${answered.correct ? "bg-ok-soft" : "bg-sunken"}`}>
              <p className={`font-semibold ${answered.correct ? "text-ok" : "text-ink"}`}>
                {answered.correct ? "Sahi! That's right." : `Not quite. It's “${answer}”.`}
              </p>
              <p className="mt-0.5 text-[15px]">{q.rec.data.meaning}</p>
              {q.rec.data.dontSay && (
                <p className="mt-1 text-sm text-muted">
                  Say &ldquo;{answer}&rdquo; instead of &ldquo;{q.rec.data.dontSay}&rdquo;.
                </p>
              )}
            </div>
            <button onClick={() => setIndex((i) => i + 1)} autoFocus className="btn-ink w-full py-3.5 text-base">
              {index + 1 < questions.length ? "Next question" : "See my score"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
