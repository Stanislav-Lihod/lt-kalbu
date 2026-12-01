import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const COURSE_DIR = fileURLToPath(new URL('../../../data/course/', import.meta.url));

interface Entry {
  answer: string;
  dir: 'across' | 'down';
  row: number;
  col: number;
  number: number;
  clue: string;
}

interface CrosswordData {
  kind: string;
  params: { words: { answer: string }[] };
  generated?: { width: number; height: number; grid: (string | null)[][]; entries: Entry[] };
}

interface FindWordsData {
  kind: string;
  params: { wordList: string };
  generated?: { size: number; grid: string[][]; words: string[] };
}

const read = (file: string) => JSON.parse(readFileSync(COURSE_DIR + file, 'utf8')) as unknown;

const crosswords = ['extra-02-kryziazodis.json', 'extra-03-kryziazodis.json'].map(
  (file) => read(file) as CrosswordData,
);
const findWords = ['extra-05-find-the-words.json', 'extra-06-find-the-words.json'].map(
  (file) => read(file) as FindWordsData,
);

describe('mots croisés générés', () => {
  it('place tous les mots sans conflit', () => {
    for (const puzzle of crosswords) {
      const gen = puzzle.generated;
      expect(gen, 'grille absente').toBeTruthy();
      if (!gen) continue;

      expect(gen.entries).toHaveLength(puzzle.params.words.length);
      expect(gen.width).toBeGreaterThan(0);
      expect(gen.width).toBeLessThanOrEqual(16);
      expect(gen.height).toBeLessThanOrEqual(16);

      for (const entry of gen.entries) {
        for (let i = 0; i < entry.answer.length; i++) {
          const row = entry.row + (entry.dir === 'down' ? i : 0);
          const col = entry.col + (entry.dir === 'across' ? i : 0);
          expect(gen.grid[row]?.[col], `${entry.answer} @${row},${col}`).toBe(entry.answer[i]);
        }
        expect(entry.clue.length).toBeGreaterThan(0);
        expect(entry.number).toBeGreaterThan(0);
      }
    }
  });
});

describe('mots mêlés générés', () => {
  it('contient chaque mot dans une ligne droite', () => {
    for (const puzzle of findWords) {
      const gen = puzzle.generated;
      expect(gen, 'grille absente').toBeTruthy();
      if (!gen) continue;

      const expected = puzzle.params.wordList
        .split(',')
        .map((w) => w.trim().toLocaleUpperCase('lt'));
      expect(gen.words).toEqual(expect.arrayContaining(expected));
      expect(gen.size).toBeGreaterThanOrEqual(10);
      expect(gen.grid).toHaveLength(gen.size);

      const dirs = [
        [0, 1],
        [1, 0],
        [1, 1],
        [-1, 1],
        [0, -1],
        [-1, 0],
        [-1, -1],
        [1, -1],
      ];

      for (const word of gen.words) {
        let found = false;
        for (let r = 0; r < gen.size && !found; r++) {
          for (let c = 0; c < gen.size && !found; c++) {
            for (const [dr, dc] of dirs) {
              let text = '';
              for (let i = 0; i < word.length; i++) {
                text += gen.grid[r + (dr ?? 0) * i]?.[c + (dc ?? 0) * i] ?? '';
              }
              if (text === word) found = true;
            }
          }
        }
        expect(found, `${word} introuvable`).toBe(true);
      }
    }
  });
});
