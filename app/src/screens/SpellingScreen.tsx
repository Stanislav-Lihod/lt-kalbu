import { Repeat, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SectionNav } from '../components/SectionNav';
import { loadWords } from '../data/load';
import type { WordEntry, WordsData } from '../data/types';
import { useT } from '../i18n';
import {
  findAudio,
  playLt,
  stopPlayback,
  useAudioManifest,
  type AudioManifest,
} from '../lib/audio';
import { findLtVoice, hasSpeechSynthesis } from '../lib/speak';
import { checkSpelling } from '../lib/spelling';

const ROUND = 20;
const ALL = 'all';

type Mode = 'see' | 'hear';
type Status = 'ok' | 'err' | null;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap] as T, result[index] as T];
  }
  return result;
}

function takeRound(pool: WordEntry[]): WordEntry[] {
  return shuffle(pool).slice(0, Math.min(ROUND, pool.length));
}

export function SpellingScreen() {
  const t = useT();
  const [data, setData] = useState<WordsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState(ALL);
  const [mode, setMode] = useState<Mode>('see');
  const [queue, setQueue] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>(null);
  const [strict, setStrict] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState<WordEntry[]>([]);
  const [rounds, setRounds] = useState(0);
  const [hasVoice, setHasVoice] = useState<boolean | null>(() =>
    hasSpeechSynthesis() ? null : false,
  );
  const input = useRef<HTMLInputElement | null>(null);
  const timer = useRef<number | null>(null);
  const audioManifest = useAudioManifest('words');
  const audioRef = useRef<AudioManifest | null>(audioManifest);

  useEffect(() => {
    audioRef.current = audioManifest;
  }, [audioManifest]);

  useEffect(() => {
    let cancelled = false;
    loadWords()
      .then((loaded) => {
        if (cancelled) return;
        setData(loaded);
        setQueue(takeRound(loaded.words));
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    input.current?.focus();
  }, [index, mode, status]);

  useEffect(() => {
    if (!hasSpeechSynthesis()) return undefined;
    const update = () => setHasVoice(findLtVoice() !== null);
    window.speechSynthesis.addEventListener('voiceschanged', update);
    const timeout = window.setTimeout(update, 0);
    return () => {
      window.clearTimeout(timeout);
      window.speechSynthesis.removeEventListener('voiceschanged', update);
    };
  }, []);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
      stopPlayback();
    },
    [],
  );

  const pool = useMemo(() => {
    const words = data?.words ?? [];
    if (category === ALL) return words;
    return words.filter((word) => word.category === category);
  }, [data, category]);

  const current = queue[index] ?? null;
  const currentAudio = current
    ? (current.audio ?? findAudio(audioManifest, current.lt))
    : undefined;
  const done = queue.length > 0 && index >= queue.length;
  const left = Math.max(0, queue.length - index);

  const clearTimer = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };

  const resetFor = (words: WordEntry[]) => {
    clearTimer();
    stopPlayback();
    setQueue(takeRound(words));
    setIndex(0);
    setValue('');
    setStatus(null);
    setCorrect(0);
    setMistakes([]);
  };

  const pickCategory = (id: string) => {
    if (id === category) return;
    setCategory(id);
    const words =
      id === ALL ? (data?.words ?? []) : (data?.words ?? []).filter((w) => w.category === id);
    resetFor(words);
  };

  const pickMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    resetFor(pool);
  };

  const pushMistake = (word: WordEntry) => {
    setMistakes((items) => (items.some((item) => item.id === word.id) ? items : [...items, word]));
  };

  useEffect(() => {
    if (mode === 'hear' && current) {
      playLt(current.lt, current.audio ?? findAudio(audioRef.current, current.lt));
    }
  }, [mode, current]);

  const advance = () => {
    timer.current = null;
    setIndex((value) => value + 1);
    setValue('');
    setStatus(null);
  };

  const check = () => {
    if (!current || status === 'ok' || !value.trim()) return;
    const outcome = strict
      ? value.toLowerCase().trim() === current.lt.toLowerCase()
        ? 'ok'
        : 'wrong'
      : checkSpelling(value, current.lt) === 'wrong'
        ? 'wrong'
        : 'ok';
    if (outcome === 'ok') {
      setStatus('ok');
      setCorrect((count) => count + 1);
      timer.current = window.setTimeout(advance, 750);
      return;
    }
    setStatus('err');
    pushMistake(current);
  };

  const skip = () => {
    if (!current || status === 'ok') return;
    clearTimer();
    pushMistake(current);
    advance();
  };

  return (
    <div className="menu spell">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('spellTitle')}</h1>
              <p className="games__sub">{t('spellSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {error ? (
          <div className="center">
            {t('error')}: {error}
          </div>
        ) : !data ? (
          <div className="center">{t('loading')}</div>
        ) : pool.length === 0 ? (
          <div className="center">{t('spellEmpty')}</div>
        ) : (
          <>
            <div className="spell__modes">
              <button
                type="button"
                className={`spell__mode ${mode === 'see' ? 'is-active' : ''}`}
                aria-pressed={mode === 'see'}
                onClick={() => pickMode('see')}
              >
                👁 {t('spellSee')}
              </button>
              <button
                type="button"
                className={`spell__mode ${mode === 'hear' ? 'is-active' : ''}`}
                aria-pressed={mode === 'hear'}
                onClick={() => pickMode('hear')}
              >
                🔊 {t('spellHear')}
              </button>
            </div>

            <div className="games__filter" role="group" aria-label={t('wordsCategories')}>
              <button
                type="button"
                className={`games__chip ${category === ALL ? 'is-active' : ''}`}
                aria-pressed={category === ALL}
                onClick={() => pickCategory(ALL)}
              >
                {t('wordsAll')}
                <small>{data.words.length}</small>
              </button>
              {data.categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`games__chip ${category === item.id ? 'is-active' : ''}`}
                  aria-pressed={category === item.id}
                  onClick={() => pickCategory(item.id)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.titleRu}
                  <small>{item.count}</small>
                </button>
              ))}
            </div>

            <div className="spell__pills">
              <span className="spell__pill">{t('spellCorrect', { n: correct })}</span>
              <span className="spell__pill">{t('spellErrors', { n: mistakes.length })}</span>
              <span className="spell__pill">{t('spellLeft', { n: left })}</span>
            </div>

            {done ? (
              <div className="spell__done">
                <strong>{t('spellDone')}</strong>
                <span>
                  {t('spellDoneSub', { correct, errors: mistakes.length, rounds: rounds + 1 })}
                </span>
                <div className="spell__actions">
                  {mistakes.length > 0 && (
                    <button
                      type="button"
                      className="spell__btn spell__btn--primary"
                      onClick={() => {
                        clearTimer();
                        setQueue(shuffle(mistakes));
                        setIndex(0);
                        setValue('');
                        setStatus(null);
                        setCorrect(0);
                        setMistakes([]);
                        setRounds((value) => value + 1);
                      }}
                    >
                      <Repeat size={15} />
                      {t('spellRepeatMistakes', { n: mistakes.length })}
                    </button>
                  )}
                  <button
                    type="button"
                    className="spell__btn"
                    onClick={() => {
                      resetFor(pool);
                      setRounds((value) => value + 1);
                    }}
                  >
                    <RotateCcw size={15} />
                    {t('spellNewSet')}
                  </button>
                </div>
              </div>
            ) : current ? (
              <>
                <div className="spell__card">
                  {mode === 'see' ? (
                    <>
                      <span className="spell__word">{current.tr}</span>
                      <span className="spell__hint">{t('spellPrompt')}</span>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="spell__play"
                        onClick={() => playLt(current.lt, currentAudio)}
                        aria-label={t('wordsListen')}
                      >
                        <Volume2 size={34} />
                      </button>
                      <span className="spell__hint">
                        {t('spellListenHint')} · <strong>{current.tr}</strong>
                      </span>
                      {hasVoice === false && !currentAudio && (
                        <span className="spell__warn">{t('spellNoVoice')}</span>
                      )}
                    </>
                  )}

                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      check();
                    }}
                  >
                    <input
                      ref={input}
                      className={`spell__input ${status ? `is-${status}` : ''}`}
                      value={value}
                      onChange={(event) => {
                        setValue(event.target.value);
                        if (status === 'err') setStatus(null);
                      }}
                      placeholder={mode === 'see' && showHint ? `${current.lt.slice(0, 2)}…` : '…'}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      disabled={status === 'ok'}
                    />
                    <div className="spell__actions">
                      <button
                        type="submit"
                        className="spell__btn spell__btn--primary"
                        disabled={status === 'ok'}
                      >
                        {t('spellCheck')}
                      </button>
                      <button type="button" className="spell__btn" onClick={skip}>
                        {t('spellSkip')} →
                      </button>
                    </div>
                  </form>

                  <p className={`spell__feedback ${status ? `is-${status}` : ''}`}>
                    {status === 'ok' && t('spellCorrectFeedback')}
                    {status === 'err' && t('spellWrongFeedback', { word: current.lt })}
                  </p>

                  {mode === 'see' && (
                    <div className="spell__toggles">
                      <label className="spell__toggle">
                        <input
                          type="checkbox"
                          checked={strict}
                          onChange={(event) => setStrict(event.target.checked)}
                        />
                        {t('spellStrict')}
                      </label>
                      <label className="spell__toggle">
                        <input
                          type="checkbox"
                          checked={showHint}
                          onChange={(event) => setShowHint(event.target.checked)}
                        />
                        {t('spellShowHint')}
                      </label>
                    </div>
                  )}
                </div>

                <div className="spell__footer">
                  <span>{t('spellWord', { n: index + 1, total: queue.length })}</span>
                  <button
                    type="button"
                    className="spell__btn"
                    onClick={() => {
                      resetFor(pool);
                      setRounds((value) => value + 1);
                    }}
                  >
                    <RotateCcw size={15} />
                    {t('spellNewSet')}
                  </button>
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
