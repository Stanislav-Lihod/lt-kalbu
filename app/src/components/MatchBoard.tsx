import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import type { DeckWord } from './WordCards';

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap] as T, result[index] as T];
  }
  return result;
}

interface MatchItem extends DeckWord {
  id: number;
}

interface Board {
  items: MatchItem[];
  left: MatchItem[];
  right: MatchItem[];
}

function createBoard(words: DeckWord[], pairs: number): Board {
  const items = shuffle(words)
    .slice(0, pairs)
    .map((word, index) => ({ ...word, id: index }));
  return { items, left: shuffle(items), right: shuffle(items) };
}

export function MatchBoard({ words, pairs = 8 }: { words: DeckWord[]; pairs?: number }) {
  const t = useT();
  const [board, setBoard] = useState<Board>(() => createBoard(words, pairs));
  const [matched, setMatched] = useState<number[]>([]);
  const [pickedLt, setPickedLt] = useState<number | null>(null);
  const [pickedRu, setPickedRu] = useState<number | null>(null);
  const [error, setError] = useState<number | null>(null);
  const [errors, setErrors] = useState(0);
  const timer = useRef<number | null>(null);

  const { items, left, right } = board;

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const reset = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setBoard(createBoard(words, pairs));
    setMatched([]);
    setPickedLt(null);
    setPickedRu(null);
    setError(null);
    setErrors(0);
  };

  const resolve = (ltId: number, ruId: number) => {
    if (ltId === ruId) {
      setMatched((value) => [...value, ltId]);
      setPickedLt(null);
      setPickedRu(null);
      setError(null);
      return;
    }
    setErrors((value) => value + 1);
    setError(ruId);
    timer.current = window.setTimeout(() => {
      setPickedLt(null);
      setPickedRu(null);
      setError(null);
      timer.current = null;
    }, 650);
  };

  const chooseLeft = (id: number) => {
    if (error !== null) return;
    if (pickedRu !== null) {
      setPickedLt(id);
      resolve(id, pickedRu);
      return;
    }
    setPickedLt((value) => (value === id ? null : id));
  };

  const chooseRight = (id: number) => {
    if (error !== null) return;
    if (pickedLt !== null) {
      setPickedRu(id);
      resolve(pickedLt, id);
      return;
    }
    setPickedRu((value) => (value === id ? null : id));
  };

  const done = matched.length === items.length && items.length > 0;

  if (!words.length) return null;

  return (
    <div className="match">
      <div className="match__top">
        <span className="match__pill">
          {t('matchFound', { done: matched.length, total: items.length })}
        </span>
        <span className="match__pill">{t('matchErrors', { n: errors })}</span>
        <button type="button" className="match__reset" onClick={reset}>
          <RotateCcw size={14} />
          {t('matchNew')}
        </button>
      </div>

      {done ? (
        <div className="match__done">
          <strong>{t('matchDone')}</strong>
          <span>{t('matchDoneSub', { n: errors })}</span>
          <button type="button" className="match__btn" onClick={reset}>
            {t('matchAgain')}
          </button>
        </div>
      ) : (
        <div className="match__grid">
          <div className="match__column">
            {left.map((item) => (
              <button
                key={`lt-${item.id}`}
                type="button"
                className={`match__item ${matched.includes(item.id) ? 'is-matched' : ''} ${
                  pickedLt === item.id ? 'is-picked' : ''
                }`}
                disabled={matched.includes(item.id)}
                onClick={() => chooseLeft(item.id)}
              >
                {item.lt}
              </button>
            ))}
          </div>
          <div className="match__column">
            {right.map((item) => (
              <button
                key={`ru-${item.id}`}
                type="button"
                className={`match__item ${matched.includes(item.id) ? 'is-matched' : ''} ${
                  pickedRu === item.id ? 'is-picked' : ''
                } ${error === item.id ? 'is-error' : ''}`}
                disabled={matched.includes(item.id)}
                onClick={() => chooseRight(item.id)}
              >
                {item.ru}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
