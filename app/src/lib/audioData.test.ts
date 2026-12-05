import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AudioManifest } from './audio';
import type {
  DictionaryBookData,
  DictionaryIndexData,
  PicturesData,
  SpeakingData,
  TextsData,
  WordsData,
  WritingData,
} from '../data/types';

const readData = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../../data/${name}`, import.meta.url), 'utf8')) as T;

const readManifest = (section: string): AudioManifest =>
  JSON.parse(
    readFileSync(new URL(`../../../data/audio/${section}.json`, import.meta.url), 'utf8'),
  ) as AudioManifest;

const normalize = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim();

const speaking = readData<SpeakingData>('speaking.json');
const writing = readData<WritingData>('writing.json');
const pictures = readData<PicturesData>('pictures.json');
const texts = readData<TextsData>('texts.json');
const words = readData<WordsData>('words.json');
function collectDictionary(book: DictionaryBookData): string[] {
  const list: string[] = [];
  const walk = (value: unknown) => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.lt === 'string' && record.kind !== 'group') list.push(record.lt);
    for (const [key, child] of Object.entries(record)) {
      if (key === 'lt' || key === 'ru' || key === 'titleLt' || key === 'shortRu') continue;
      if (key === 'words' && Array.isArray(child)) {
        for (const word of child) {
          if (!word || typeof word !== 'object') continue;
          const entry = word as Record<string, unknown>;
          if (typeof entry.lt === 'string' && entry.kind !== 'group') list.push(entry.lt);
        }
        continue;
      }
      walk(child);
    }
  };
  walk(book);
  return list;
}

const dictionaryIndex = readData<DictionaryIndexData>('dictionary/index.json');

const expected: Record<string, string[]> = {
  speaking: speaking.questions.map((item) => item.question),
  writing: [...Object.values(writing.starters), ...writing.tasks.map((task) => task.modelLt)],
  pictures: pictures.topics.flatMap((topic) => topic.variants.map((variant) => variant.answer)),
  texts: texts.topics.flatMap((topic) => topic.paragraphs.map((paragraph) => paragraph.lt)),
  words: words.words.filter((word) => !word.audio).map((word) => word.lt),
};

for (const book of dictionaryIndex.books) {
  expected[`dictionary-${book.id}`] = collectDictionary(
    readData<DictionaryBookData>(`dictionary/${book.id}.json`),
  );
}

describe('data/audio', () => {
  it('index перечисляет все манифесты', () => {
    const index = readData<{ sections: Record<string, number> }>('audio/index.json');
    for (const section of Object.keys(expected)) {
      const manifest = readManifest(section);
      expect(index.sections[section]).toBe(Object.keys(manifest.entries).length);
    }
  });

  for (const [section, list] of Object.entries(expected)) {
    it(`${section}: каждый текст озвучен`, () => {
      const manifest = readManifest(section);
      const missing = list
        .map(normalize)
        .filter((text, index, all) => text && all.indexOf(text) === index)
        .filter((text) => !manifest.entries[text]);
      expect(missing).toEqual([]);
      expect(manifest.voice).toBe('ingute');
      expect(manifest.scale).toBe(section.startsWith('dictionary-') ? 1.6 : 1.3);
    });

    it(`${section}: файлы существуют и не пустые`, () => {
      const manifest = readManifest(section);
      for (const entry of Object.values(manifest.entries)) {
        const path = new URL(`../../../data${entry.file}`, import.meta.url);
        expect(existsSync(path)).toBe(true);
        expect(statSync(path).size).toBeGreaterThan(0);
        expect(entry.duration).toBeGreaterThan(0);
      }
    });
  }
});
