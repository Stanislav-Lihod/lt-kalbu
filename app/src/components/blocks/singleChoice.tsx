import { useMemo, useState } from 'react';
import type { SingleChoiceSetBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { seededShuffle } from '../../lib/shuffle';
import { useProgress } from '../../store/progress';

interface SingleDraft {
  index: number;
  picked: number | null;
  score: number;
  finished: boolean;
}

export function SingleChoiceSetView({ block }: { block: SingleChoiceSetBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const choices = block.params.choices;
  const total = choices.length;
  const restored = useRestoredDraft<SingleDraft>(block.id, total);

  // La première réponse est toujours la bonne (règle du type SingleChoiceSet).
  // Порядок стабилен (seed от id задания), иначе после перезагрузки
  // сохранённый индекс указывал бы на другой вариант.
  const decks = useMemo(
    () =>
      choices.map((c, i) =>
        seededShuffle(
          c.answers.map((text, j) => ({ text, correct: j === 0 })),
          `${block.id}:${i}`,
        ),
      ),
    [choices, block.id],
  );

  const [index, setIndex] = useState(restored?.index ?? 0);
  const [picked, setPicked] = useState<number | null>(restored?.picked ?? null);
  const [score, setScore] = useState(restored?.score ?? 0);
  const [finished, setFinished] = useState(restored?.finished ?? false);
  useDraftSaver(block.id, total, { index, picked, score, finished });

  const deck = decks[index] ?? [];
  const choice = choices[index];

  if (!choice) return null;

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (deck[i]?.correct) setScore((s) => s + 1);
  }

  function next() {
    const nextIndex = index + 1;
    if (nextIndex >= choices.length) {
      setResult(block.id, score, choices.length);
      setFinished(true);
      return;
    }
    setIndex(nextIndex);
    setPicked(null);
  }

  return (
    <div className="ex">
      <div className="meta-row">
        <span>
          {index + 1} {t('of')} {choices.length}
        </span>
        <span>
          {t('score')}: {score}
        </span>
      </div>
      <div className="progress-line">
        <i style={{ width: `${((index + (picked !== null ? 1 : 0)) / choices.length) * 100}%` }} />
      </div>

      <div className="prose" dangerouslySetInnerHTML={{ __html: choice.question }} />

      {deck.map((answer, i) => {
        const cls =
          picked === null ? '' : answer.correct ? 'is-correct' : picked === i ? 'is-wrong' : '';
        return (
          <button key={i} type="button" className={`opt ${cls}`} onClick={() => pick(i)}>
            <span className="opt__mark">{picked === i ? '●' : ''}</span>
            <span dangerouslySetInnerHTML={{ __html: answer.text }} />
          </button>
        );
      })}

      {picked !== null && !finished && (
        <div className="ex__actions">
          <button type="button" className="btn" onClick={next}>
            {index + 1 === choices.length ? t('finish') : t('next')}
          </button>
        </div>
      )}

      {finished && (
        <div className={`ex__result ${score === choices.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {choices.length}
        </div>
      )}
    </div>
  );
}
