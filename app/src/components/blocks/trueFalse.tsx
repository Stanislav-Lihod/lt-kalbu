import { useState } from 'react';
import type { TrueFalseBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface TrueFalseDraft {
  values: (boolean | null)[];
  checked: boolean;
}

export function TrueFalseView({ block }: { block: TrueFalseBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const statements = block.params.statements;
  const restored = useRestoredDraft<TrueFalseDraft>(block.id, statements.length);
  const [values, setValues] = useState<(boolean | null)[]>(
    () => restored?.values ?? statements.map(() => null),
  );
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, statements.length, { values, checked });

  const score = statements.reduce(
    (sum, statement, index) => sum + (values[index] === statement.correct ? 1 : 0),
    0,
  );
  const trueLabel = block.params.trueLabel ?? '✓';
  const falseLabel = block.params.falseLabel ?? '✗';

  return (
    <div className="ex true-false">
      <ol className="true-false__list">
        {statements.map((statement, index) => {
          const value = values[index] ?? null;
          const correct = checked && value === statement.correct;
          const wrong = checked && value !== null && value !== statement.correct;
          return (
            <li
              key={statement.text}
              className={`true-false__row ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`}
            >
              <span className="true-false__text">{statement.text}</span>
              <span className="true-false__acts">
                {[
                  { label: trueLabel, value: true },
                  { label: falseLabel, value: false },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    className={`true-false__btn ${value === option.value ? 'is-active' : ''}`}
                    aria-pressed={value === option.value}
                    onClick={() => {
                      const next = [...values];
                      next[index] = option.value;
                      setValues(next);
                      setChecked(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, score, statements.length);
          }}
          disabled={checked}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(statements.map((statement) => statement.correct));
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(statements.map(() => null));
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked ? (
        <div className={`ex__result ${score === statements.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {statements.length}
        </div>
      ) : null}
    </div>
  );
}
