"use client";

import Dexie, { type EntityTable } from "dexie";
import type { Category, Change, FillerCount } from "./schema";
import type { DailyWords, Word } from "./words";

export type CheckSource = "write" | "hinglish" | "speak";

export interface CheckRecord {
  id?: number;
  createdAt: number;
  input: string;
  corrected: string;
  changes: Change[];
  tip: string;
  /** Where it came from. Missing on old records = "write". */
  source?: CheckSource;
  /** Speaking practice extras */
  question?: string;
  fillers?: FillerCount[];
  fluent?: string;
  feedback?: string[];
}

export interface MistakeRecord {
  id?: number;
  checkId: number;
  createdAt: number;
  category: Category;
  original: string;
  fixed: string;
  explanation: string;
}

export interface PracticeRecord {
  id?: number;
  mistakeId: number;
  createdAt: number;
  correct: boolean;
}

/** Today's 5 words, fetched once per day and kept on this device. */
export interface DailyWordsRecord extends DailyWords {
  fetchedAt: number;
}

/** A word you marked: saved to practise, or already known. */
export interface WordRecord {
  key: string; // lowercase word
  data: Word;
  status: "saved" | "known";
  day: string;
  markedAt: number;
  right: number;
  wrong: number;
}

/** Everything is stored in the browser (IndexedDB). Nothing leaves your device except the text you check. */
export const db = new Dexie("galti") as Dexie & {
  checks: EntityTable<CheckRecord, "id">;
  mistakes: EntityTable<MistakeRecord, "id">;
  practice: EntityTable<PracticeRecord, "id">;
  dailyWords: EntityTable<DailyWordsRecord, "day">;
  words: EntityTable<WordRecord, "key">;
};

db.version(1).stores({
  checks: "++id, createdAt",
  mistakes: "++id, checkId, createdAt, category",
});

// v2: practice quiz answers
db.version(2).stores({
  checks: "++id, createdAt",
  mistakes: "++id, checkId, createdAt, category",
  practice: "++id, mistakeId, createdAt",
});

// v3 was an earlier word-list experiment ("vocab" table); declared so browsers that ran it upgrade cleanly.
db.version(3).stores({
  checks: "++id, createdAt",
  mistakes: "++id, checkId, createdAt, category",
  practice: "++id, mistakeId, createdAt",
  vocab: "id, learnedAt",
});

// v4: AI daily words. Drops the old "vocab" table.
db.version(4).stores({
  checks: "++id, createdAt",
  mistakes: "++id, checkId, createdAt, category",
  practice: "++id, mistakeId, createdAt",
  vocab: null,
  dailyWords: "day",
  words: "key, status, markedAt",
});

export async function saveCheck(
  input: string,
  result: Omit<CheckRecord, "id" | "createdAt" | "input"> & { provider?: string },
) {
  // Only keep the fields we store (the API may send extra ones, like "provider").
  const { corrected, changes, tip, source = "write", question, fillers, fluent, feedback } = result;
  return db.transaction("rw", db.checks, db.mistakes, async () => {
    const createdAt = Date.now();
    const checkId = (await db.checks.add({
      createdAt,
      input,
      corrected,
      changes,
      tip,
      source,
      question,
      fillers,
      fluent,
      feedback,
    })) as number;
    await db.mistakes.bulkAdd(
      changes.map(({ original, fixed, category, explanation }) => ({
        checkId,
        createdAt,
        original,
        fixed,
        category,
        explanation,
      })),
    );
    return checkId;
  });
}

export async function deleteCheck(id: number) {
  await db.transaction("rw", db.checks, db.mistakes, db.practice, async () => {
    const ids = (await db.mistakes.where("checkId").equals(id).primaryKeys()) as number[];
    await db.practice.where("mistakeId").anyOf(ids).delete();
    await db.mistakes.where("checkId").equals(id).delete();
    await db.checks.delete(id);
  });
}

export async function clearAll() {
  await db.transaction("rw", [db.checks, db.mistakes, db.practice, db.dailyWords, db.words], async () => {
    await db.checks.clear();
    await db.mistakes.clear();
    await db.practice.clear();
    await db.dailyWords.clear();
    await db.words.clear();
  });
}

export async function savePracticeAnswer(mistakeId: number, correct: boolean) {
  await db.practice.add({ mistakeId, correct, createdAt: Date.now() });
}

/** Mark a word as saved (to practise) or known. Tapping the same status again clears it. */
export async function markWord(word: Word, status: WordRecord["status"], day: string) {
  const key = word.word.toLowerCase();
  const existing = await db.words.get(key);
  if (existing?.status === status) {
    await db.words.delete(key);
    return null;
  }
  const rec: WordRecord = {
    key,
    data: word,
    status,
    day,
    markedAt: Date.now(),
    right: existing?.right ?? 0,
    wrong: existing?.wrong ?? 0,
  };
  await db.words.put(rec);
  return rec;
}

export async function saveWordAnswer(key: string, correct: boolean) {
  await db.words.where("key").equals(key).modify((w) => {
    if (correct) w.right++;
    else w.wrong++;
  });
}
