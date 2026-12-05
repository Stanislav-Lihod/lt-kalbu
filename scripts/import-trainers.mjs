#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');
const SOURCE = path.resolve(
  process.argv[2] ?? process.env.TRAINERS_SOURCE ?? path.join(ROOT, '..', 'lithuania-kalbos'),
);

const load = (file) => import(pathToFileURL(path.join(SOURCE, 'src', 'data', file)).href);

const overrides = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'scripts', 'trainers', 'writing.json'), 'utf8'),
);

const [{ writingTasks }, { speakingTopics, speakingQuestions }] = await Promise.all([
  load('writingTasks.js'),
  load('speakingQuestions.js'),
]);

const tasks = writingTasks.map((task) => ({
  ...task,
  ...(overrides.models[task.id] ?? {}),
}));

const generatedAt = new Date().toISOString();

fs.writeFileSync(
  path.join(DATA, 'writing.json'),
  JSON.stringify({ generatedAt, starters: overrides.starters, tasks }),
);

fs.writeFileSync(
  path.join(DATA, 'speaking.json'),
  JSON.stringify({ generatedAt, topics: speakingTopics, questions: speakingQuestions }),
);

console.log(`data/writing.json: ${tasks.length} заданий, без личных данных`);
console.log(
  `data/speaking.json: ${speakingTopics.length} тем, ${speakingQuestions.length} вопросов`,
);
