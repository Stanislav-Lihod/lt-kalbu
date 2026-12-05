#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'texts.json');
const SOURCE = path.resolve(
  process.argv[2] ?? process.env.TEXTS_SOURCE ?? path.join(ROOT, '..', 'lithuania-kalbos', 'src', 'data'),
);

const load = (file) => import(pathToFileURL(path.join(SOURCE, file)).href);

const [{ topics }, { examTextsById }, { exact, stems }] = await Promise.all([
  load('topics.js'),
  load('examTexts.js'),
  load('examDictionary.js'),
]);

const missing = topics.filter((topic) => !(examTextsById[topic.id]?.length > 0));
if (missing.length > 0) {
  throw new Error(`Нет текстов для тем: ${missing.map((topic) => topic.id).join(', ')}`);
}

const payload = {
  generatedAt: new Date().toISOString(),
  topics: topics.map((topic) => ({
    id: topic.id,
    nr: topic.nr,
    titleLt: topic.lt,
    titleRu: topic.ru,
    paragraphs: examTextsById[topic.id].map((paragraph) => ({
      id: paragraph.id,
      lt: paragraph.lt,
    })),
  })),
  dictionary: { exact, stems },
};

fs.writeFileSync(OUT, JSON.stringify(payload));

const paragraphs = payload.topics.reduce((sum, topic) => sum + topic.paragraphs.length, 0);
console.log(
  `data/texts.json: ${payload.topics.length} тем, ${paragraphs} абзацев, ` +
    `${Object.keys(exact).length} точных форм, ${Object.keys(stems).length} основ`,
);
