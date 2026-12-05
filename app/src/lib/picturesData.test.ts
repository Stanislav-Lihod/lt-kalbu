import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { PicturesData } from '../data/types';

const DATA_URL = new URL('../../../data/pictures.json', import.meta.url);
const IMAGES_URL = new URL('../../../data/pictures/', import.meta.url);

const data = JSON.parse(readFileSync(DATA_URL, 'utf8')) as PicturesData;

describe('data/pictures.json', () => {
  it('содержит все темы и варианты', () => {
    expect(data.topics.length).toBe(37);
    expect(data.topics.reduce((sum, topic) => sum + topic.variants.length, 0)).toBe(39);
  });

  it('не содержит повторяющихся тем и номеров', () => {
    const ids = new Set(data.topics.map((topic) => topic.id));
    const numbers = new Set(data.topics.map((topic) => topic.nr));
    expect(ids.size).toBe(data.topics.length);
    expect(numbers.size).toBe(data.topics.length);
  });

  it('у каждой темы есть картинка и описание', () => {
    for (const topic of data.topics) {
      expect(topic.title.trim().length).toBeGreaterThan(0);
      expect(topic.variants.length).toBeGreaterThan(0);
      for (const variant of topic.variants) {
        expect(variant.image.startsWith('/pictures/')).toBe(true);
        const file = variant.image.replace('/pictures/', '');
        expect(existsSync(new URL(file, IMAGES_URL))).toBe(true);
        expect(variant.answer.trim().length).toBeGreaterThan(0);
        expect(variant.translation.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
