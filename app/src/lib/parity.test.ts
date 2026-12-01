import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isGapCorrect, normalizeAnswer, parseBlanks } from './blanks';
import { parseDragText } from './dragText';

const COURSE_DIR = fileURLToPath(new URL('../../../data/course/', import.meta.url));

interface Block {
  kind: string;
  id: string;
  params: { questions?: (string | { text: string })[]; textField?: string };
}

function loadBlocks(): Block[] {
  return readdirSync(COURSE_DIR)
    .filter((file) => /^\d+\.json$/.test(file))
    .flatMap((file) => {
      const lesson = JSON.parse(readFileSync(COURSE_DIR + file, 'utf8')) as {
        chapters: { blocks: Block[] }[];
      };
      return lesson.chapters.flatMap((chapter) => chapter.blocks);
    });
}

describe('parseBlanks', () => {
  it('accepte l’alternative multiple et ignore les espaces', () => {
    const { gaps } = parseBlanks(['<p>Čia yra *Vilniaus universitetas * ir *Kaunas*.</p>']);
    expect(gaps).toHaveLength(2);
    expect(gaps[0]?.answers).toEqual(['Vilniaus universitetas']);
    expect(isGapCorrect(gaps[0]!, '  vilniaus   UNIVERSITETAS ')).toBe(true);
    expect(isGapCorrect(gaps[0]!, 'vilniaus')).toBe(false);
  });

  it('gère les alternatives séparées par /', () => {
    const { gaps } = parseBlanks(['<p>*Kyjivas / Kijevas*</p>']);
    expect(gaps[0]?.answers).toEqual(['Kyjivas', 'Kijevas']);
    expect(isGapCorrect(gaps[0]!, 'kijevas')).toBe(true);
  });

  it('garde les diacritiques significatifs', () => {
    expect(normalizeAnswer('Ąžuolas')).not.toBe(normalizeAnswer('Azuolas'));
    expect(normalizeAnswer('Ąžuolas')).toBe('ąžuolas');
  });
});

describe('cours réel : parité des réponses', () => {
  const blocks = loadBlocks();
  const blanks = blocks.filter((b) => b.kind === 'blanks');
  const dragTexts = blocks.filter((b) => b.kind === 'dragText');

  it('contient les blocs attendus', () => {
    expect(blanks.length).toBe(184);
    expect(dragTexts.length).toBe(43);
  });

  it('chaque trou accepte au moins sa première réponse', () => {
    let gaps = 0;
    const problems: string[] = [];
    for (const block of blanks) {
      const parsed = parseBlanks(block.params.questions ?? []);
      if (!parsed.gaps.length) problems.push(`${block.id}: aucun trou`);
      for (const gap of parsed.gaps) {
        gaps++;
        const reference = gap.answers[0];
        if (!reference) problems.push(`${block.id}: réponse vide`);
        else if (!isGapCorrect(gap, reference)) problems.push(`${block.id}: ${reference} refusé`);
      }
      const placeholders = (parsed.html.match(/data-gap="/g) ?? []).length;
      if (placeholders !== parsed.gaps.length)
        problems.push(`${block.id}: placeholders incohérents`);
    }
    expect(problems).toEqual([]);
    // 936 trous attendus dans les 10 leçons.
    expect(gaps).toBe(936);
  });

  it('chaque exercice glisser-déposer garde toutes ses étiquettes', () => {
    let words = 0;
    for (const block of dragTexts) {
      const parsed = parseDragText(block.params.textField ?? '');
      expect(parsed.answers.length).toBeGreaterThan(0);
      for (const alternatives of parsed.answers) {
        expect(alternatives[0]).toBeTruthy();
        words++;
      }
    }
    expect(words).toBe(331);
  });
});
