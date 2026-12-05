import { describe, expect, it } from 'vitest';
import type { TextsDictionary } from '../data/types';
import { cleanWord, createTranslator, googleTranslateUrl, tokenize } from './textWords';

const dictionary: TextsDictionary = {
  exact: {
    ir: 'и',
    labas: 'привет',
    'labas rytas': 'доброе утро',
  },
  stems: {
    mok: 'учиться',
    mokytoj: 'учитель',
    'su ': 'с',
  },
};

describe('tokenize', () => {
  it('отделяет литовские слова от пунктуации', () => {
    expect(tokenize('Labas, pasauli!')).toEqual([
      { value: 'Labas', word: true },
      { value: ', ', word: false },
      { value: 'pasauli', word: true },
      { value: '!', word: false },
    ]);
  });

  it('не считает словами цифры', () => {
    expect(tokenize('2020')).toEqual([{ value: '2020', word: false }]);
  });
});

describe('cleanWord', () => {
  it('убирает пунктуацию и приводит к нижнему регистру', () => {
    expect(cleanWord('„Labas!“')).toBe('labas');
  });
});

describe('createTranslator', () => {
  const translate = createTranslator(dictionary);

  it('находит точную форму', () => {
    expect(translate('Ir')).toBe('и');
  });

  it('находит форму с пунктуацией', () => {
    expect(translate('labas,')).toBe('привет');
    expect(translate('mokausi')).toBe('учиться');
  });

  it('находит основу по префиксу', () => {
    expect(translate('mokytojas')).toBe('учитель');
  });

  it('предпочитает более длинную основу', () => {
    expect(translate('mokytojai')).toBe('учитель');
  });

  it('возвращает null для неизвестного слова', () => {
    expect(translate('nesamone')).toBeNull();
  });

  it('не ищет по основам с пробелами', () => {
    expect(translate('su')).toBeNull();
  });
});

describe('googleTranslateUrl', () => {
  it('кодирует слово', () => {
    expect(googleTranslateUrl('labas rytas')).toContain('labas%20rytas');
  });
});
