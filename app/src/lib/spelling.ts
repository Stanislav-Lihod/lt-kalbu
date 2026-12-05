const FOLD: Record<string, string> = {
  ą: 'a',
  č: 'c',
  ę: 'e',
  ė: 'e',
  į: 'i',
  š: 's',
  ų: 'u',
  ū: 'u',
  ž: 'z',
};

export function foldLt(value: string): string {
  return [...value.toLowerCase()]
    .map((char) => FOLD[char] ?? char)
    .join('')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizeAnswer(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export type SpellingResult = 'ok' | 'diacritics' | 'wrong';

export function checkSpelling(input: string, expected: string): SpellingResult {
  const value = normalizeAnswer(input);
  const answer = normalizeAnswer(expected);
  if (!value) return 'wrong';
  if (value === answer) return 'ok';
  if (foldLt(value) === foldLt(answer)) return 'diacritics';
  return 'wrong';
}

export function countWords(text: string): number {
  return text.match(/[\p{L}\p{M}ąčęėįšųūž]+/giu)?.length ?? 0;
}
