import { describe, expect, it } from 'vitest';
import type { WordEntry } from '../data/types';
import {
  BOX_DAYS,
  DAY_MS,
  countLearned,
  dueAt,
  isLearned,
  nextBox,
  selectDeck,
  weightOf,
  type WordStates,
} from './words';

const word = (id: string, lessons = ['01']): WordEntry => ({
  id,
  lessons,
  lt: `lt-${id}`,
  tr: `ru-${id}`,
  category: 'pazintys',
});

const words = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => word(id));

describe('коробки и интервалы', () => {
  it('«знаю» поднимает коробку до максимума, «не знаю» сбрасывает', () => {
    expect(nextBox(0, true)).toBe(1);
    expect(nextBox(3, true)).toBe(4);
    expect(nextBox(4, true)).toBe(4);
    expect(nextBox(4, false)).toBe(0);
  });

  it('срок показа зависит от коробки', () => {
    const now = 1_000_000;
    expect(dueAt(0, now)).toBe(now);
    expect(dueAt(1, now)).toBe(now + DAY_MS);
    expect(dueAt(2, now)).toBe(now + 3 * DAY_MS);
    expect(dueAt(4, now)).toBe(now + 21 * DAY_MS);
    expect(BOX_DAYS).toEqual([0, 1, 3, 7, 21]);
  });

  it('чем хуже коробка, тем больше вес', () => {
    expect(weightOf(0)).toBeGreaterThan(weightOf(2));
    expect(weightOf(2)).toBeGreaterThan(weightOf(4));
  });

  it('выученным считается слово с третьей коробки', () => {
    expect(isLearned(2)).toBe(false);
    expect(isLearned(3)).toBe(true);
  });
});

describe('выбор колоды', () => {
  it('берёт новые слова и не повторяется', () => {
    const deck = selectDeck(words, {}, 4, 0, () => 0.5);
    expect(deck).toHaveLength(4);
    expect(new Set(deck.map((w) => w.id)).size).toBe(4);
  });

  it('сначала отдаёт слова, у которых подошёл срок', () => {
    const now = 10 * DAY_MS;
    const states: WordStates = {
      a: { box: 4, due: now + DAY_MS, seen: 5, correct: 5, wrong: 0, at: 0, lessons: ['01'] },
      b: { box: 4, due: now - DAY_MS, seen: 5, correct: 5, wrong: 0, at: 0, lessons: ['01'] },
      c: { box: 4, due: now + 5 * DAY_MS, seen: 5, correct: 5, wrong: 0, at: 0, lessons: ['01'] },
    };
    const deck = selectDeck([word('a'), word('b'), word('c')], states, 1, now, () => 0);
    expect(deck[0]?.id).toBe('b');
  });

  it('добирает колоду из слов с будущим сроком', () => {
    const now = 10 * DAY_MS;
    const states: WordStates = {
      a: { box: 1, due: now + 2 * DAY_MS, seen: 1, correct: 1, wrong: 0, at: 0, lessons: ['01'] },
      b: { box: 2, due: now + DAY_MS, seen: 2, correct: 2, wrong: 0, at: 0, lessons: ['01'] },
    };
    const deck = selectDeck([word('a'), word('b')], states, 2, now, () => 0.99);
    expect(deck).toHaveLength(2);
    expect(deck[0]?.id).toBe('b');
  });

  it('возвращает не больше слов, чем есть', () => {
    expect(selectDeck(words.slice(0, 2), {}, 20)).toHaveLength(2);
  });
});

describe('прогресс', () => {
  it('считает выученные слова', () => {
    const states: WordStates = {
      a: { box: 3, due: 0, seen: 3, correct: 3, wrong: 0, at: 0, lessons: ['01'] },
      b: { box: 0, due: 0, seen: 1, correct: 0, wrong: 1, at: 0, lessons: ['01'] },
    };
    expect(countLearned([word('a'), word('b'), word('c')], states)).toBe(1);
  });
});
