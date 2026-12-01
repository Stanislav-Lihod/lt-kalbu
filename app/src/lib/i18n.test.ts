import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DICT_DIR = ROOT + 'scripts/i18n/dict/';
const COURSE_DIR = ROOT + 'data/course/';

const UKRAINIAN_WORD =
  /(?<![а-яё])(завдання|наприклад|вставте|знайдіть|напишіть|позначте|прийменник\w*|сполучник\w*|знаходиться|зображення|наступне|закрити|прикметник\w*|взуття|аксесуари|фрази)(?![а-яё])/i;

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, 'utf8')) as T;
}

describe('русский слой', () => {
  it('глоссарий покрывает все статьи словарей', () => {
    const glossary = readJson<Record<string, string>>(ROOT + 'scripts/i18n/glossary.json');
    const missing: string[] = [];
    for (const file of readdirSync(DICT_DIR)) {
      if (!/^zodynas-\d+\.json$|^zodynas-bendras\.json$/.test(file)) continue;
      const entries = readJson<{ lt: string; uk: string }[]>(DICT_DIR + file);
      for (const entry of entries) {
        if (!glossary[entry.uk]) missing.push(`${file}: ${entry.uk}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('в данных уроков нет украинских строк', () => {
    const leftovers: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node === 'string') {
        if (/[іїєґІЇЄҐ]/.test(node) || UKRAINIAN_WORD.test(node)) {
          leftovers.push(node);
        }
        return;
      }
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      if (!node || typeof node !== 'object') return;
      Object.values(node).forEach(walk);
    };
    for (const file of readdirSync(COURSE_DIR)) {
      if (!/^\d+\.json$/.test(file)) continue;
      walk(readJson<unknown>(COURSE_DIR + file));
    }
    expect(leftovers).toEqual([]);
  });
});
