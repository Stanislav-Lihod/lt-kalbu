import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BlanksBlock } from '../../data/types';
import { useT } from '../../i18n';
import { isGapCorrect, parseBlanks } from '../../lib/blanks';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface BlanksDraft {
  values: string[];
  checked: boolean;
}

export function BlanksView({ block }: { block: BlanksBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const { html, gaps } = useMemo(() => parseBlanks(block.params.questions ?? []), [block]);
  const container = useRef<HTMLDivElement>(null);
  const previousHtml = useRef(html);
  const total = gaps.length;
  const restored = useRestoredDraft<BlanksDraft>(block.id, total);
  const [slots, setSlots] = useState<HTMLElement[]>([]);
  const [values, setValues] = useState<string[]>(() => restored?.values ?? gaps.map(() => ''));
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, total, { values, checked });

  useEffect(() => {
    if (!container.current) return;
    container.current.innerHTML = html;
    setSlots([...container.current.querySelectorAll<HTMLElement>('[data-gap]')]);
    // Восстановленные ответы не трогаем; чистим только при смене данных задания.
    if (previousHtml.current !== html) {
      previousHtml.current = html;
      setValues(gaps.map(() => ''));
      setChecked(false);
    }
  }, [html, gaps]);

  const correctness = gaps.map((gap, i) => isGapCorrect(gap, values[i] ?? ''));
  const score = correctness.filter(Boolean).length;

  function check() {
    setChecked(true);
    setResult(block.id, score, gaps.length);
  }

  function reveal() {
    setValues(gaps.map((g) => g.answers[0] ?? ''));
    setChecked(true);
  }

  return (
    <div className="ex">
      {block.params.text && (
        <div className="prose" dangerouslySetInnerHTML={{ __html: block.params.text }} />
      )}

      <div ref={container} className="prose blanks" />

      {slots.map((slot, i) =>
        createPortal(
          <input
            key={i}
            className={`blanks__input ${checked ? (correctness[i] ? 'is-correct' : 'is-wrong') : ''}`}
            value={values[i] ?? ''}
            onChange={(e) => {
              const next = [...values];
              next[i] = e.target.value;
              setValues(next);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              const nextSlot = slots[i + 1];
              nextSlot?.querySelector('input')?.focus();
              if (!nextSlot) check();
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode="text"
            aria-label={`${t('chapter')} ${i + 1}`}
          />,
          slot,
        ),
      )}

      <div className="ex__actions">
        <button type="button" className="btn" onClick={check} disabled={checked}>
          {t('check')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={reveal}>
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(gaps.map(() => ''));
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${score === gaps.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {gaps.length}
          {score !== gaps.length && (
            <>
              {' — '}
              {gaps
                .map((g, i) => (correctness[i] ? null : g.answers[0]))
                .filter(Boolean)
                .join(', ')}
            </>
          )}
        </div>
      )}
    </div>
  );
}
