import { describe, expect, it } from 'vitest';
import { isLessonKey } from './progress';

describe('isLessonKey', () => {
  const extras = ['02-kryziazodis', '03-flashcards'];

  it('относит задания урока к его префиксу', () => {
    expect(isLessonKey('01/c4/b10', '01', extras)).toBe(true);
    expect(isLessonKey('01/c1/b2', '01', extras)).toBe(true);
  });

  it('не трогает задания других уроков', () => {
    expect(isLessonKey('02/c4/b10', '01', extras)).toBe(false);
    expect(isLessonKey('10/c1/b2', '01', extras)).toBe(false);
  });

  it('учитывает дополнительные задания урока', () => {
    expect(isLessonKey('extra:02-kryziazodis', '02', extras)).toBe(true);
    expect(isLessonKey('extra:05-find-the-words', '02', extras)).toBe(false);
  });
});
