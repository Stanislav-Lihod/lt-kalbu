import type { TextsDictionary } from '../data/types';

const WORD_RE = /^[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+$/;
const SPLIT_RE = /([A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+)/g;

export interface TextToken {
  value: string;
  word: boolean;
}

export type TranslateWord = (word: string) => string | null;

export function tokenize(text: string): TextToken[] {
  return text
    .split(SPLIT_RE)
    .filter((value) => value.length > 0)
    .map((value) => ({ value, word: WORD_RE.test(value) }));
}

export function cleanWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,!?;:()«»"„“—–-]+/g, '')
    .trim();
}

export function createTranslator(dictionary: TextsDictionary): TranslateWord {
  const { exact, stems } = dictionary;
  const stemKeys = Object.keys(stems)
    .filter((key) => !key.includes(' '))
    .sort((a, b) => b.length - a.length);

  return (raw) => {
    const word = cleanWord(raw);
    if (!word) return null;
    if (Object.prototype.hasOwnProperty.call(exact, word)) return exact[word] ?? null;
    if (Object.prototype.hasOwnProperty.call(stems, word)) return stems[word] ?? null;
    for (const stem of stemKeys) {
      if (stem.length >= 3 && word.startsWith(stem)) return stems[stem] ?? null;
    }
    return null;
  };
}

export function googleTranslateUrl(word: string): string {
  return `https://translate.google.com/?sl=lt&tl=ru&text=${encodeURIComponent(word)}&op=translate`;
}
