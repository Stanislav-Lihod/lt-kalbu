import { useState } from 'react';
import type { ChoiceBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { htmlToText } from '../../lib/html';
import { useProgress } from '../../store/progress';

interface ChoiceDraft {
  picked: number[];
  checked: boolean;
}

export function ChoiceView({ block }: { block: ChoiceBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const multiple = block.params.behaviour?.multiple ?? false;
  const answers = block.params.answers;
  const total = answers.length;
  const restored = useRestoredDraft<ChoiceDraft>(block.id, total);
  const [picked, setPicked] = useState<number[]>(restored?.picked ?? []);
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, total, { picked, checked });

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
            clearResult(block.id);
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
              {t('correctAnswer')}:{' '}
              {correctIndexes.map((i) => htmlToText(answers[i]?.text)).join(', ')}
            </>
          )}
        </div>
      )}
    </div>
  );
}
