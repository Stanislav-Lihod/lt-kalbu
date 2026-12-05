import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { WordsData } from '../data/types';

const WORDS_URL = new URL('../../../data/words.json', import.meta.url);
const COURSE_URL = new URL('../../../data/course/words.json', import.meta.url);

const data = JSON.parse(readFileSync(WORDS_URL, 'utf8')) as WordsData;
const course = JSON.parse(readFileSync(COURSE_URL, 'utf8')) as {
  words: { id: string; lt: string; tr: string; lessons: string[] }[];
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[.,!?;:()«»"„“—–-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const key = (lt: string, tr: string) => `${normalize(lt)}||${normalize(tr)}`;

describe('data/words.json', () => {
  it('содержит все категории и корректные счётчики', () => {
    const ids = new Set(data.categories.map((category) => category.id));
    expect(ids.size).toBe(data.categories.length);
    expect(ids.size).toBe(13);
    for (const category of data.categories) {
      expect(category.count).toBe(
        data.words.filter((word) => word.category === category.id).length,
      );
    }
  });

  it('не содержит слов без категории и пустых переводов', () => {
    const ids = new Set(data.categories.map((category) => category.id));
    for (const word of data.words) {
      expect(ids.has(word.category)).toBe(true);
      expect(word.lt.trim().length).toBeGreaterThan(0);
      expect(word.tr.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(word.lessons)).toBe(true);
    }
  });

  it('не содержит повторяющихся id и пар слово-перевод', () => {
    const wordIds = new Set(data.words.map((word) => word.id));
    const pairs = new Set(data.words.map((word) => key(word.lt, word.tr)));
    expect(wordIds.size).toBe(data.words.length);
    expect(pairs.size).toBe(data.words.length);
  });

  it('сохраняет все слова курса вместе с уроками', () => {
    const merged = new Map(data.words.map((word) => [word.id, word]));
    for (const word of course.words) {
      const saved = merged.get(word.id);
      expect(saved).toBeDefined();
      expect(saved?.lt).toBe(word.lt);
      expect(saved?.tr).toBe(word.tr);
      expect(saved?.lessons).toEqual(word.lessons);
    }
  });

  it('содержит слова из тематического словаря', () => {
    expect(data.words.length).toBeGreaterThan(course.words.length);
    expect(data.words.some((word) => word.lessons.length === 0)).toBe(true);
  });
});
