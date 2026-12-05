const RUSSIAN_ONLY = /[ыэъёяЫЭЪЁЯ]/g;
const LT_DIACRITICS = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/;
const WORD_RE = /[\p{L}\p{M}ąčęėįšųūž]+/giu;

export interface WritingReport {
  count: number;
  countOk: boolean;
  capitalOk: boolean;
  dotOk: boolean;
  russianLetters: string[];
  hasDiacritics: boolean;
  overlap: number;
}

export function splitWords(text: string): string[] {
  return text.match(WORD_RE) ?? [];
}

function stem(word: string): string {
  return word.toLowerCase().slice(0, 5);
}

export function similarity(mine: string[], modelText: string): number {
  const mineSet = new Set(mine.map(stem));
  if (!mineSet.size) return 0;
  const modelSet = new Set(splitWords(modelText).map(stem));
  let hits = 0;
  const model = [...modelSet];
  for (const item of mineSet) {
    if (model.some((entry) => entry === item || entry.startsWith(item) || item.startsWith(entry))) {
      hits += 1;
    }
  }
  return Math.round((hits / mineSet.size) * 100);
}

export function analyzeWriting(text: string, modelText: string): WritingReport {
  const trimmed = text.trim();
  const count = trimmed ? splitWords(trimmed).length : 0;
  return {
    count,
    countOk: count >= 20 && count <= 30,
    capitalOk: !trimmed || /^[A-ZĄČĘĖĮŠŲŪŽ]/.test(trimmed),
    dotOk: !trimmed || /[.!?…]$/.test(trimmed),
    russianLetters: [...new Set(trimmed.match(RUSSIAN_ONLY) ?? [])],
    hasDiacritics: LT_DIACRITICS.test(trimmed),
    overlap: trimmed ? similarity(splitWords(trimmed), modelText) : 0,
  };
}
