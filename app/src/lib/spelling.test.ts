import { describe, expect, it } from 'vitest';
import { checkSpelling, countWords, foldLt, normalizeAnswer } from './spelling';

describe('spelling', () => {
  it('нормализует ответ', () => {
    expect(normalizeAnswer('  Labas   rytas  ')).toBe('labas rytas');
  });

  it('сворачивает литовские диакритики', () => {
    expect(foldLt('ąčęėįšųūž')).toBe('aceeisuuz');
    expect(foldLt('Žąsis')).toBe('zasis');
  });

  it('принимает точный ответ', () => {
    expect(checkSpelling('labas rytas', 'Labas rytas')).toBe('ok');
  });

  it('отличает ответ без диакритики', () => {
    expect(checkSpelling('zasis', 'žąsis')).toBe('diacritics');
  });

  it('считает ошибкой другой ответ', () => {
    expect(checkSpelling('laba diena', 'labas rytas')).toBe('wrong');
    expect(checkSpelling('   ', 'labas')).toBe('wrong');
  });

  it('считает слова в тексте', () => {
    expect(countWords('Labas, kaip sekasi?')).toBe(3);
    expect(countWords('')).toBe(0);
  });
});
