import { ChevronLeft, ChevronRight, RotateCcw, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useT } from '../i18n';
import { playLt } from '../lib/audio';

export interface DeckWord {
  lt: string;
  ru: string;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap] as T, result[index] as T];
  }
  return result;
}

export function WordCards({
  words,
  audioFor,
}: {
  words: DeckWord[];
  audioFor?: (text: string) => string | undefined;
}) {
  const t = useT();
  const [order, setOrder] = useState(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const current = order[index] ?? null;

  if (!current) return null;

  const restart = () => {
    setOrder(shuffle(words));
    setIndex(0);
    setFlipped(false);
  };

  const move = (delta: number) => {
    setIndex((value) => Math.min(Math.max(value + delta, 0), order.length - 1));
    setFlipped(false);
  };

  return (
    <div className="deck">
      <div className="deck__top">
        <span className="deck__count">
          {t('wordsCounter', { index: index + 1, total: order.length })}
        </span>
        <button
          type="button"
          className="deck__icon"
          onClick={restart}
          aria-label={t('deckRestart')}
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className={`deck__card ${flipped ? 'is-flipped' : ''}`}>
        <button type="button" className="deck__flip" onClick={() => setFlipped((value) => !value)}>
          <span className="deck__side">{flipped ? current.ru : current.lt}</span>
          <span className="deck__hint">{flipped ? current.lt : t('wordsFlipHint')}</span>
        </button>
        {!flipped && (
          <button
            type="button"
            className="deck__audio"
            onClick={() => playLt(current.lt, audioFor?.(current.lt))}
            aria-label={t('wordsListen')}
          >
            <Volume2 size={18} />
          </button>
        )}
      </div>

      <div className="deck__nav">
        <button type="button" className="deck__btn" onClick={() => move(-1)} disabled={index === 0}>
          <ChevronLeft size={16} />
          {t('deckPrevious')}
        </button>
        <button
          type="button"
          className="deck__btn"
          onClick={() => move(1)}
          disabled={index >= order.length - 1}
        >
          {t('deckNext')}
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
