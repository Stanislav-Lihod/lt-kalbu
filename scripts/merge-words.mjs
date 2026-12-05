#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { CATEGORIES, categorizeCourseWord } from './lib/wordCategories.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'data', 'words.json');
const COURSE = path.join(ROOT, 'data', 'course', 'words.json');
const OVERRIDES = path.join(ROOT, 'scripts', 'words', 'course-categories.json');
const SOURCE = path.resolve(
  process.env.WORDS_SOURCE ??
    path.join(ROOT, '..', 'lithuania-kalbos', 'src', 'data', 'words.js'),
);

const normalize = (value) =>
  value
    .toLowerCase()
    .replace(/[.,!?;:()«»"„“—–-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const pairKey = (lt, ru) => `${normalize(lt)}||${normalize(ru)}`;

const { wordsByCategory } = await import(pathToFileURL(SOURCE).href);
const course = JSON.parse(fs.readFileSync(COURSE, 'utf8')).words;
const overrides = JSON.parse(fs.readFileSync(OVERRIDES, 'utf8'));

const categoryIds = new Set(CATEGORIES.map((category) => category.id));
const themeCategoryByPair = new Map();
const themeWords = [];

for (const [category, items] of Object.entries(wordsByCategory)) {
  if (!categoryIds.has(category)) throw new Error(`Неизвестная категория: ${category}`);
  for (const item of items) themeCategoryByPair.set(pairKey(item.lt, item.ru), category);
  for (const item of items) themeWords.push({ ...item, category });
}

const words = [];
const ids = new Set();
const seen = new Set();
let merged = 0;

for (const word of course) {
  const key = pairKey(word.lt, word.tr);
  const themeCategory = themeCategoryByPair.get(key);
  const category = overrides[word.id] ?? themeCategory ?? categorizeCourseWord(word, overrides);
  if (!categoryIds.has(category)) throw new Error(`Неизвестная категория: ${category}`);
  if (themeCategory) merged += 1;
  words.push({
    id: word.id,
    lt: word.lt,
    tr: word.tr,
    lessons: word.lessons,
    ...(word.audio ? { audio: word.audio } : {}),
    category,
  });
  ids.add(word.id);
  seen.add(key);
}

for (const word of themeWords) {
  const key = pairKey(word.lt, word.ru);
  if (seen.has(key)) continue;
  let id = `theme-${createHash('sha1').update(key).digest('hex').slice(0, 12)}`;
  while (ids.has(id)) id += 'x';
  words.push({ id, lt: word.lt, tr: word.ru, lessons: [], category: word.category });
  ids.add(id);
  seen.add(key);
}

const counts = Object.fromEntries(CATEGORIES.map((category) => [category.id, 0]));
for (const word of words) counts[word.category] += 1;

const payload = {
  generatedAt: new Date().toISOString(),
  categories: CATEGORIES.map((category) => ({ ...category, count: counts[category.id] })),
  words,
};

if (words.length !== ids.size) throw new Error('Повторяющиеся id в словаре');
if (words.length !== seen.size) throw new Error('Повторяющиеся пары слов в словаре');

fs.writeFileSync(OUT, JSON.stringify(payload));

const added = words.length - course.length;
console.log(
  `data/words.json: ${words.length} слов, ${CATEGORIES.length} категорий, ` +
    `${merged} совпадений склеено, ${added} новых`,
);
console.log(
  payload.categories.map((category) => `${category.icon} ${category.titleRu}: ${category.count}`).join('\n'),
);
