import type { WordEntry } from '../data/types';

export const DECK_SIZE = 20;
/** Интервалы повторения по коробкам Лейтнера, в днях. */
export const BOX_DAYS = [0, 1, 3, 7, 21];
export const MAX_BOX = BOX_DAYS.length - 1;
export const DAY_MS = 24 * 60 * 60 * 1000;
/** Слово считается выученным с третьей коробки. */
export const LEARNED_BOX = 3;

export interface WordState {
  box: number;
  /** Когда слово снова показать (таймстемп). */
  due: number;
  seen: number;
  correct: number;
  wrong: number;
  /** Последний ответ. */
  at: number;
  /** Уроки слова: нужны для сброса прогресса одного урока. */
  lessons: string[];
}

export type WordStates = Record<string, WordState>;

export function nextBox(box: number, known: boolean): number {
  if (!known) return 0;
  return Math.min(MAX_BOX, Math.max(0, box) + 1);
}

export function dueAt(box: number, now: number): number {
  const days = BOX_DAYS[Math.min(MAX_BOX, Math.max(0, box))] ?? 0;
  return now + days * DAY_MS;
}

/** Вес для случайного выбора: плохо знакомые слова выпадают чаще. */
export function weightOf(box: number): number {
  return 2 ** (MAX_BOX - Math.min(MAX_BOX, Math.max(0, box)));
}

export function isLearned(box: number): boolean {
  return box >= LEARNED_BOX;
}

interface Candidate {
  word: WordEntry;
  weight: number;
}

/** Взвешенный выбор без повторов. */
function pickWeighted(pool: Candidate[], count: number, rng: () => number): WordEntry[] {
  const items = [...pool];
  const picked: WordEntry[] = [];
  while (picked.length < count && items.length) {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let r = rng() * total;
    let index = 0;
    for (; index < items.length; index++) {
      r -= items[index]?.weight ?? 0;
      if (r <= 0) break;
    }
    const [chosen] = items.splice(Math.min(index, items.length - 1), 1);
    if (chosen) picked.push(chosen.word);
  }
  return picked;
}

/**
 * Колода на подход: сначала слова, у которых срок подошёл (и новые), с весом
 * по коробке; если их меньше `size`, добираем остальные по ближайшему сроку.
 */
export function selectDeck(
  words: WordEntry[],
  states: WordStates,
  size = DECK_SIZE,
  now = Date.now(),
  rng: () => number = Math.random,
): WordEntry[] {
  const due: Candidate[] = [];
  const rest: { word: WordEntry; due: number }[] = [];
  for (const word of words) {
    const state = states[word.id];
    if (!state) {
      due.push({ word, weight: weightOf(0) });
      continue;
    }
    if (state.due <= now) due.push({ word, weight: weightOf(state.box) });
    else rest.push({ word, due: state.due });
  }
  const picked = pickWeighted(due, size, rng);
  if (picked.length < size) {
    rest.sort((a, b) => a.due - b.due);
    for (const item of rest) {
      if (picked.length >= size) break;
      picked.push(item.word);
    }
  }
  return picked;
}

/** Сколько слов уже встречалось (есть любая запись прогресса). */
export function countStarted(words: WordEntry[], states: WordStates): number {
  return words.filter((word) => Boolean(states[word.id])).length;
}

/** Сколько слов уже выучено (3–4 коробка). */
export function countLearned(words: WordEntry[], states: WordStates): number {
  return words.filter((word) => {
    const state = states[word.id];
    return state ? isLearned(state.box) : false;
  }).length;
}
