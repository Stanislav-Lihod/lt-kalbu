#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'dictionary');
const SOURCE = path.resolve(
  process.argv[2] ?? process.env.DICTIONARY_SOURCE ?? path.join(ROOT, '..', 'lithuania-kalbos'),
);

const load = (file) => import(pathToFileURL(path.join(SOURCE, 'src', 'data', file)).href);

const [{ books }, { knyga1Sections }, { knyga2Sections }, { knyga3 }, { knyga4 }] = await Promise.all([
  load('books.js'),
  load('knyga1/index.js'),
  load('knyga2/index.js'),
  load('knyga3/index.js'),
  load('knyga4/index.js'),
]);

const SIGNATURES = {
  'knyga-1': { sections: knyga1Sections },
  'knyga-2': { sections: knyga2Sections },
  'knyga-3': knyga3,
  'knyga-4': knyga4,
};

const entriesOf = (section) =>
  (section.words ?? []).filter((word) => word.kind !== 'group').length;

const countLessons = (sections) => sections.reduce((sum, section) => sum + entriesOf(section), 0);
const countThemes = (book) =>
  book.parts.reduce((sum, part) => sum + part.themes.reduce((n, theme) => n + theme.words.length, 0), 0);

const meta = books.map((book) => {
  const wordCount =
    book.kind === 'thematic' ? countThemes(SIGNATURES[book.id]) : countLessons(book.sections);
  return {
    id: book.id,
    nr: book.nr,
    titleRu: book.titleRu,
    titleLt: book.titleLt,
    subtitleLt: book.subtitleLt,
    year: book.year,
    wordUnit: book.wordUnit,
    tone: book.tone,
    kind: book.kind,
    partCount: book.partCount ?? null,
    themeCount: book.themeCount ?? null,
    wordCount,
  };
});

fs.mkdirSync(OUT, { recursive: true });

for (const book of books) {
  const source = SIGNATURES[book.id];
  const payload = { generatedAt: new Date().toISOString(), ...meta.find((m) => m.id === book.id) };
  if (book.kind === 'lessons') payload.sections = source.sections;
  else payload.parts = source.parts;
  fs.writeFileSync(path.join(OUT, `${book.id}.json`), JSON.stringify(payload));
}

fs.writeFileSync(
  path.join(OUT, 'index.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), books: meta }),
);

for (const book of meta) {
  console.log(`${book.id}: ${book.titleRu} — ${book.wordCount} слов`);
}
