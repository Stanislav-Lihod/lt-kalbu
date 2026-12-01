import { useState } from 'react';
import type { ChoiceBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progress';

export function ChoiceView({ block }: { block: ChoiceBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const multiple = block.params.behaviour?.multiple ?? false;
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const answers = block.params.answers;
  const correctIndexes = answers.map((a, i) => (a.correct ? i : -1)).filter((i) => i >= 0);

  function toggle(index: number) {
    if (checked) return;
    if (multiple) {
      setPicked((prev) =>
        prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
      );
    } else {
      setPicked([index]);
    }
  }

  function check() {
    setChecked(true);
    const score = picked.filter((i) => correctIndexes.includes(i)).length;
    const penalty = picked.filter((i) => !correctIndexes.includes(i)).length;
    setResult(block.id, Math.max(0, score - (multiple ? penalty : 0)), correctIndexes.length || 1);
  }

  const score = picked.filter((i) => correctIndexes.includes(i)).length;

  return (
    <div className="ex">
      <div className="prose" dangerouslySetInnerHTML={{ __html: block.params.question }} />
      <p className="ex__task">{multiple ? t('selectMore') : t('selectOne')}</p>

      {answers.map((answer, i) => {
        const isPicked = picked.includes(i);
        const isCorrect = answer.correct;
        const cls = checked
          ? isCorrect
            ? 'is-correct'
            : isPicked
              ? 'is-wrong'
              : ''
          : isPicked
            ? 'is-selected'
            : '';
        return (
          <button key={i} type="button" className={`opt ${cls}`} onClick={() => toggle(i)}>
            <span className="opt__mark">{isPicked ? '✓' : ''}</span>
            <span dangerouslySetInnerHTML={{ __html: answer.text }} />
          </button>
        );
      })}

      <div className="ex__actions">
        <button type="button" className="btn" onClick={check} disabled={!picked.length || checked}>
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setPicked([]);
            setChecked(false);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${score === correctIndexes.length ? 'is-ok' : 'is-bad'}`}>
          {score === correctIndexes.length ? t('correct') : t('wrong')}
          {score !== correctIndexes.length && (
            <>
              {' — '}
              {t('correctAnswer')}: {correctIndexes.map((i) => answers[i]?.text ?? '').join(', ')}
            </>
          )}
        </div>
      )}
    </div>
  );
}
