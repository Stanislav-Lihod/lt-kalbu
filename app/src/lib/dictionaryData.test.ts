import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DictionaryBookData, DictionaryEntry, DictionaryIndexData } from '../data/types';

const INDEX_URL = new URL('../../../data/dictionary/index.json', import.meta.url);
const index = JSON.parse(readFileSync(INDEX_URL, 'utf8')) as DictionaryIndexData;

const loadBook = (id: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../data/dictionary/${id}.json`, import.meta.url), 'utf8'),
  ) as DictionaryBookData;

const isGroup = (entry: DictionaryEntry) => 'kind' in entry && entry.kind === 'group';

describe('data/dictionary', () => {
  it('содержит четыре книги с ожидаемым объёмом', () => {
    expect(index.books.map((book) => book.id)).toEqual([
      'knyga-1',
      'knyga-2',
      'knyga-3',
      'knyga-4',
    ]);
    expect(index.books.map((book) => book.wordCount)).toEqual([601, 1626, 8853, 365]);
  });

  it('каждая книга совпадает с метаданными индекса', () => {
    for (const meta of index.books) {
      const book = loadBook(meta.id);
      expect(book.id).toBe(meta.id);
      expect(book.kind).toBe(meta.kind);
      if (book.kind === 'lessons') {
        expect(book.sections?.length).toBeGreaterThan(0);
        const count = (book.sections ?? []).reduce(
          (sum, section) => sum + section.words.filter((word) => !isGroup(word)).length,
          0,
        );
        expect(count).toBe(meta.wordCount);
      } else {
        expect(book.parts?.length).toBeGreaterThan(0);
        const count = (book.parts ?? []).reduce(
          (sum, part) => sum + part.themes.reduce((inner, theme) => inner + theme.words.length, 0),
          0,
        );
        expect(count).toBe(meta.wordCount);
      }
    }
  });

  it('не содержит пустых слов и переводов', () => {
    for (const meta of index.books) {
      const book = loadBook(meta.id);
      const entries =
        book.kind === 'lessons'
          ? (book.sections ?? []).flatMap((section) => section.words)
          : (book.parts ?? []).flatMap((part) => part.themes.flatMap((theme) => theme.words));
      for (const entry of entries) {
        expect(entry.lt.trim().length).toBeGreaterThan(0);
        expect(entry.ru.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('сохраняет формы глаголов в книге 4', () => {
    const book = loadBook('knyga-4');
    const words = (book.parts ?? []).flatMap((part) => part.themes.flatMap((theme) => theme.words));
    expect(words.length).toBe(365);
    expect(words.every((word) => Boolean(word.f?.trim()))).toBe(true);
  });

  it('не содержит повторяющихся тем внутри книги', () => {
    const book = loadBook('knyga-3');
    const ids = (book.parts ?? []).flatMap((part) => part.themes.map((theme) => theme.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
