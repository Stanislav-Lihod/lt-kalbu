import { describe, expect, it } from 'vitest';
import { htmlToText } from './html';

describe('htmlToText', () => {
  it('убирает теги вокруг короткого ответа', () => {
    expect(htmlToText('<div>Ne</div>')).toBe('Ne');
  });

  it('разворачивает вложенные теги и лишние пробелы', () => {
    expect(htmlToText('<div><p>Ji&nbsp;bijo</p>\n <span>slidinėti.</span></div>')).toBe(
      'Ji bijo slidinėti.',
    );
  });

  it('декодирует сущности', () => {
    expect(htmlToText('A &amp; B &lt;C&gt; &quot;D&quot;')).toBe('A & B <C> "D"');
  });

  it('возвращает пустую строку для пустого ввода', () => {
    expect(htmlToText('')).toBe('');
    expect(htmlToText(null)).toBe('');
    expect(htmlToText(undefined)).toBe('');
  });
});
