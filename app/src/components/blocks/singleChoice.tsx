import { useMemo, useState } from 'react';
import type { SingleChoiceSetBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progress';

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function SingleChoiceSetView({ block }: { block: SingleChoiceSetBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const choices = block.params.choices;

  // La première réponse est toujours la bonne (règle du type SingleChoiceSet).
  const decks = useMemo(
    () => choices.map((c) => shuffle(c.answers.map((text, i) => ({ text, correct: i === 0 })))),
    [choices],
  );

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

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
