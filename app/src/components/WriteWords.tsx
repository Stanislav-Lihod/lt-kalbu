import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import { playLt } from '../lib/audio';
import { checkSpelling } from '../lib/spelling';
import type { DeckWord } from './WordCards';

type Result = 'ok' | 'diacritics' | 'wrong' | null;

export function WriteWords({
  words,
  audioFor,
}: {
  words: DeckWord[];
  audioFor?: (text: string) => string | undefined;
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [result, setResult] = useState<Result>(null);
  const [done, setDone] = useState(0);
  const timer = useRef<number | null>(null);
  const input = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    input.current?.focus();
  }, [index]);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  if (!words.length) return null;

  if (index >= words.length) {
    return (
      <div className="write-words__done">
        <strong>{t('writeDone')}</strong>
        <span>{t('writeDoneSub', { n: done })}</span>
        <button
          type="button"
          className="write-words__btn"
          onClick={() => {
            setIndex(0);
            setDone(0);
            setValue('');
            setResult(null);
          }}
        >
          {t('writeAgain')}
        </button>
      </div>
    );
  }

  const current = words[index];

  if (!current) return null;

  const next = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setIndex((value) => value + 1);
    setValue('');
    setResult(null);
  };

  const check = () => {
    if (!value.trim() || result === 'ok') return;
    const outcome = checkSpelling(value, current.lt);
    setResult(outcome);
    if (outcome === 'ok') {
      setDone((count) => count + 1);
      timer.current = window.setTimeout(next, 750);
    }
  };

  const previous = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setIndex((value) => Math.max(0, value - 1));
    setValue('');
    setResult(null);
  };

  return (
    <div className="write-words">
      <div className="write-words__top">
        <span>{t('wordsCounter', { index: index + 1, total: words.length })}</span>
        <span>{t('writeDoneCount', { n: done })}</span>
        <button
          type="button"
          className="write-words__icon"
          onClick={() => playLt(current.lt, audioFor?.(current.lt))}
        >
          <Volume2 size={15} />
          {t('wordsListen')}
        </button>
      </div>

      <p className="write-words__prompt">{current.ru}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          check();
        }}
      >
        <input
          ref={input}
          className={`write-words__input ${result ? `is-${result}` : ''}`}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (result === 'wrong') setResult(null);
          }}
          placeholder={t('writePlaceholder')}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={result === 'ok'}
        />
        <div className="write-words__actions">
          <button
            type="submit"
            className="write-words__btn write-words__btn--primary"
            disabled={result === 'ok'}
          >
            {t('writeCheck')}
          </button>
          <button type="button" className="write-words__btn" onClick={next}>
            {t('writeSkip')}
          </button>
        </div>
      </form>

      <p className={`write-words__feedback ${result ? `is-${result}` : ''}`}>
        {result === 'ok' && t('writeCorrect')}
        {result === 'diacritics' && t('writeDiacritics', { word: current.lt })}
        {result === 'wrong' && t('writeWrong', { word: current.lt })}
      </p>

      <div className="write-words__nav">
        <button
          type="button"
          className="write-words__btn"
          onClick={previous}
          disabled={index === 0}
        >
          <ChevronLeft size={16} />
          {t('deckPrevious')}
        </button>
        <button type="button" className="write-words__btn" onClick={next}>
          {t('deckNext')}
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
