import { useMemo, useState } from 'react';
import type { FlashcardsBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progress';

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('lt');

/** Mélange déterministe (dérivé de l'id du bloc) : rendu pur, ordre stable. */
function seededShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function FlashcardsView({ block }: { block: FlashcardsBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const cards = useMemo(() => block.params.cards ?? [], [block]);
  const random = block.params.randomCards ?? false;

  const order = useMemo(() => {
    const list = cards.map((_, i) => i);
    return random ? seededShuffle(list, block.id) : list;
  }, [cards, random, block.id]);

  const [step, setStep] = useState(0);
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const card = cards[order[step] ?? 0];
  if (!card) return null;

  const correct = normalize(value) === normalize(card.answer);

  const next = () => {
    if (step + 1 >= order.length) {
      setResult(block.id, score, order.length);
      setDone(true);
      return;
    }
    setStep(step + 1);
    setValue('');
    setChecked(false);
  };

  if (done) {
    return (
      <div className="ex">
        <div className={`ex__result ${score === order.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {order.length}
        </div>
        <div className="ex__actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStep(0);
              setScore(0);
              setDone(false);
              setValue('');
              setChecked(false);
            }}
          >
            {t('retry')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ex">
      {block.params.description && <p className="ex__task">{block.params.description}</p>}
      <div className="meta-row">
        <span>
          {step + 1} {t('of')} {order.length}
        </span>
        <span>
          {t('score')}: {score}
        </span>
      </div>

      {card.image && (
        <figure className="fig fig--narrow">
          <img src={card.image.path} alt="" loading="lazy" />
        </figure>
      )}

      <input
        className="fc__input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (!checked) {
            setChecked(true);
            if (correct) setScore((s) => s + 1);
          } else {
            next();
          }
        }}
        placeholder={t('yourAnswer')}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={checked}
      />

      {checked && (
        <div className={`ex__result ${correct ? 'is-ok' : 'is-bad'}`}>
          {correct ? t('correct') : `${t('wrong')} — ${t('correctAnswer')}: ${card.answer}`}
        </div>
      )}

      <div className="ex__actions">
        {!checked ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setChecked(true);
              if (correct) setScore((s) => s + 1);
            }}
          >
            {t('check')}
          </button>
        ) : (
          <button type="button" className="btn" onClick={next}>
            {step + 1 >= order.length ? t('finish') : t('next')}
          </button>
        )}
      </div>
    </div>
  );
}
