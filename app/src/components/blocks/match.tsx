import { useMemo, useState } from 'react';
import type { MatchBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface MatchDraft {
  values: (number | null)[];
  checked: boolean;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const acceptedOptions = (right: string | string[]): string[] =>
  Array.isArray(right) ? right : [right];

export function MatchView({ block }: { block: MatchBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const pairs = block.params.pairs;
  const options = useMemo(
    () => block.params.options ?? pairs.flatMap((pair) => acceptedOptions(pair.right)),
    [block, pairs],
  );
  const restored = useRestoredDraft<MatchDraft>(block.id, pairs.length);
  const [values, setValues] = useState<(number | null)[]>(
    () => restored?.values ?? pairs.map(() => null),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, pairs.length, { values, checked });

  const reusable = pairs.some((pair) => Array.isArray(pair.right));

  const score = pairs.reduce((sum, pair, index) => {
    const value = values[index];
    const option = value === null || value === undefined ? null : options[value];
    return sum + (option != null && acceptedOptions(pair.right).includes(option) ? 1 : 0);
  }, 0);

  const take = (optionIndex: number) => {
    if (!reusable) {
      setValues((current) => current.map((value) => (value === optionIndex ? null : value)));
    }
    if (selected === null) return;
    setValues((current) => {
      const next = [...current];
      next[selected] = optionIndex;
      return next;
    });
    setSelected(null);
    setChecked(false);
  };

  return (
    <div className="ex match">
      {block.params.leftTitle || block.params.rightTitle ? (
        <div className="match__heads">
          <span>{block.params.leftTitle}</span>
          <span>{block.params.rightTitle}</span>
        </div>
      ) : null}
      <div className="match__grid">
        <div className="match__col">
          {pairs.map((pair, index) => {
            const optionIndex = values[index];
            const option =
              optionIndex === null || optionIndex === undefined ? null : options[optionIndex];
            const correct =
              checked && option != null && acceptedOptions(pair.right).includes(option);
            const wrong =
              checked && option != null && !acceptedOptions(pair.right).includes(option);
            return (
              <button
                key={`${pair.left}-${index}`}
                type="button"
                className={[
                  'match__item',
                  selected === index ? 'is-selected' : '',
                  option !== null && option !== undefined ? 'is-linked' : '',
                  correct ? 'is-correct' : '',
                  wrong ? 'is-wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setSelected(selected === index ? null : index)}
              >
                <span className="match__index">{index + 1}</span>
                <span className="match__text">{pair.left}</span>
              </button>
            );
          })}
        </div>
        <div className="match__col">
          {options.map((option, index) => {
            const linked = values.includes(index);
            return (
              <button
                key={`${option}-${index}`}
                type="button"
                className={`match__item match__item--option ${linked ? 'is-linked' : ''}`}
                onClick={() => take(index)}
              >
                <span className="match__index">{LETTERS[index] ?? index + 1}</span>
                <span className="match__text">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, score, pairs.length);
          }}
          disabled={checked}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(
              pairs.map((pair) => {
                const index = options.indexOf(acceptedOptions(pair.right)[0] ?? '');
                return index >= 0 ? index : null;
              }),
            );
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(pairs.map(() => null));
            setSelected(null);
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked ? (
        <div className={`ex__result ${score === pairs.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {pairs.length}
        </div>
      ) : null}
    </div>
  );
}
