#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'pictures.json');
const IMAGES = path.join(DATA, 'pictures');
const SOURCE = path.resolve(
  process.argv[2] ?? process.env.PICTURES_SOURCE ?? path.join(ROOT, '..', 'lithuania-kalbos'),
);

const load = (file) => import(pathToFileURL(path.join(SOURCE, 'src', 'data', file)).href);

const { pictureTopics } = await load('pictureTopics.js');

fs.mkdirSync(IMAGES, { recursive: true });

const topics = pictureTopics.map((topic) => ({
  id: topic.id,
  nr: topic.nr,
  title: topic.title,
  variants: (topic.variants ?? []).map((variant) => {
    const file = path.basename(variant.image);
    const src = path.join(SOURCE, 'public', 'images', 'picture-topics', file);
    const dest = path.join(IMAGES, file);
    if (!fs.existsSync(src)) throw new Error(`Нет картинки: ${src}`);
    fs.copyFileSync(src, dest);
    return {
      label: variant.label ?? null,
      image: `/pictures/${file}`,
      description: variant.description ?? '',
      answer: variant.answer ?? '',
      translation: variant.translation ?? '',
      notes: variant.notes ?? [],
      questions: variant.questions ?? [],
    };
  }),
}));

const payload = { generatedAt: new Date().toISOString(), topics };

fs.writeFileSync(OUT, JSON.stringify(payload));

const variants = topics.reduce((sum, topic) => sum + topic.variants.length, 0);
console.log(`data/pictures.json: ${topics.length} тем, ${variants} вариантов, ${variants} картинок`);
