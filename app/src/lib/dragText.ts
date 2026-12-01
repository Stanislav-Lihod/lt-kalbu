/** Analyse et correction des exercices « glisser un mot dans le texte » (H5P.DragText). */

export type DragToken = { type: 'text'; value: string } | { type: 'gap'; index: number };

export interface ParsedDragText {
  tokens: DragToken[];
  /** Alternatives acceptées pour chaque trou. */
  answers: string[][];
}

const GAP_RE = /\*([^*]+)\*/;

export function parseDragText(source: string): ParsedDragText {
  const tokens: DragToken[] = [];
  const answers: string[][] = [];
  let rest = source;

  for (;;) {
    const match = GAP_RE.exec(rest);
    if (!match) {
      if (rest) tokens.push({ type: 'text', value: rest });
      break;
    }
    if (match.index > 0) tokens.push({ type: 'text', value: rest.slice(0, match.index) });
    const alternatives = (match[1] ?? '')
      .split('/')
      .map((a) => a.trim())
      .filter(Boolean);
    answers.push(alternatives.length ? alternatives : ['']);
    tokens.push({ type: 'gap', index: answers.length - 1 });
    rest = rest.slice(match.index + match[0].length);
  }

  return { tokens, answers };
}
