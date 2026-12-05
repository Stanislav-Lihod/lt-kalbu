import { describe, expect, it } from 'vitest';
import { analyzeWriting, similarity, splitWords } from './writing';

const model =
  'Labas, Aiste! Noriu pakviesti tave i kino teatra. Bilietas kainuoja desimt euru. Susitikime prie kino.';

describe('writing', () => {
  it('делит текст на слова', () => {
    expect(splitWords('Labas, kaip sekasi?')).toEqual(['Labas', 'kaip', 'sekasi']);
  });

  it('считает совпадение с образцом', () => {
    expect(similarity(splitWords('labas kaip sekasi'), 'labas kaip sekasi')).toBe(100);
    expect(similarity([], model)).toBe(0);
  });

  it('проверяет объём, регистр и точку', () => {
    const short = analyzeWriting('Labas.', model);
    expect(short.count).toBe(1);
    expect(short.countOk).toBe(false);
    expect(short.capitalOk).toBe(true);
    expect(short.dotOk).toBe(true);
  });

  it('находит русские буквы и диакритику', () => {
    const report = analyzeWriting('Ёжик, žąsis.', model);
    expect(report.russianLetters).toContain('Ё');
    expect(report.hasDiacritics).toBe(true);
  });

  it('подсвечивает отсутствие заглавной и точки', () => {
    const report = analyzeWriting('labas', model);
    expect(report.capitalOk).toBe(false);
    expect(report.dotOk).toBe(false);
  });
});
