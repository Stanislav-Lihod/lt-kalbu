/** Analyse et correction des exercices « texte à trous » (H5P.Blanks). */

export interface Gap {
  /** Toutes les réponses acceptées pour ce trou. */
  answers: string[];
}

const ESCAPED_STAR = '\u0000STAR\u0000';

/**
 * Une question H5P est du HTML où chaque `*réponse*` marque un trou.
 * Les alternatives s'écrivent `réponse1/réponse2`, `\*` échappe une étoile.
 */
export function parseBlanks(raw: (string | { text: string })[]): { html: string; gaps: Gap[] } {
  const gaps: Gap[] = [];
  const parts = raw.map((entry) => (typeof entry === 'string' ? entry : entry.text));
  const html = parts
    .join('\n')
    .replaceAll('\\*', ESCAPED_STAR)
    .replace(/\*([^*]+)\*/g, (_match, body: string) => {
      const answers = body
        .split('/')
        .map((a) => a.trim())
        .filter(Boolean);
      gaps.push({ answers: answers.length ? answers : [body.trim()] });
      return `<span data-gap="${gaps.length - 1}"></span>`;
    })
    .replaceAll(ESCAPED_STAR, '*');
  return { html, gaps };
}

/**
 * Comparaison volontairement tolérante : casse et espaces ignorés.
 * Les diacritiques lituaniens restent significatifs (ą ≠ a).
 */
export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('lt');
}

export function isGapCorrect(gap: Gap, value: string): boolean {
  const normalized = normalizeAnswer(value);
  if (!normalized) return false;
  return gap.answers.some((answer) => normalizeAnswer(answer) === normalized);
}

/** Score d'un exercice rempli, sans tenir compte des trous vides. */
export function scoreBlanks(gaps: Gap[], values: string[]): number {
  return gaps.reduce((sum, gap, i) => (isGapCorrect(gap, values[i] ?? '') ? sum + 1 : sum), 0);
}
