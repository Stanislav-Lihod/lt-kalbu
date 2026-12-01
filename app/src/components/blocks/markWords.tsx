import { useMemo, useState } from 'react';
import type { MarkWordsBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

const WORD = /\*([^*]+)\*/g;

interface MarkWordsDraft {
  picked: number[];
  checked: boolean;
}

/**
 * `*слово*` превращается в кликабельный span, а остальная разметка H5P
 * (`<p>`, `<strong>`, `<br>`) остаётся как есть — раньше она выводилась
 * текстом и на экране были видны теги.
 */
function buildHtml(
  source: string,
  picked: Set<number>,
  checked: boolean,
): { html: string; count: number } {
  let count = 0;
  const html = source.replace(WORD, (_, word: string) => {
    const index = count++;
    const classes = ['mw__w'];
    if (picked.has(index)) classes.push(checked ? 'is-correct' : 'is-picked');
    return `<span class="${classes.join(' ')}" data-w="${index}" role="button" tabindex="${
      checked ? '-1' : '0'
    }">${word}</span>`;
  });
  return { html, count };
}

export function MarkWordsView({ block }: { block: MarkWordsBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);

  const text = block.params.textField ?? '';
  const wordCount = useMemo(() => (text.match(WORD) ?? []).length, [text]);
  const restored = useRestoredDraft<MarkWordsDraft>(block.id, wordCount);
  const [picked, setPicked] = useState<Set<number>>(() => new Set(restored?.picked ?? []));
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, wordCount, { picked: [...picked], checked });

  const { html } = useMemo(() => buildHtml(text, picked, checked), [text, picked, checked]);

  const correct = picked.size;
  const wrong = 0;

  function toggle(index: number) {
    if (checked) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function wordAt(node: EventTarget): number | null {
    const element = node instanceof HTMLElement ? node.closest<HTMLElement>('[data-w]') : null;
    if (!element) return null;
    const index = Number(element.dataset.w);
    return Number.isNaN(index) ? null : index;
  }

  return (
    <div className="ex">
      {block.params.taskDescription && (
        <div
          className="ex__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
        />
      )}
      <p className="ex__task">{t('tapWords')}</p>

      <div
        className="prose mw"
        dangerouslySetInnerHTML={{ __html: html }}
        onClick={(e) => {
          const index = wordAt(e.target);
          if (index !== null) toggle(index);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          const index = wordAt(e.target);
          if (index === null) return;
          e.preventDefault();
          toggle(index);
        }}
      />

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, Math.max(0, correct - wrong), wordCount);
          }}
          disabled={checked || picked.size === 0}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setPicked(new Set());
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${correct === wordCount ? 'is-ok' : 'is-bad'}`}>
          {correct} {t('of')} {wordCount}
        </div>
      )}
    </div>
  );
}
