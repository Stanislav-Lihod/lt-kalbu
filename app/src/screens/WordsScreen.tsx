import { Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProgressRing } from '../components/ProgressRing';
import { SectionNav } from '../components/SectionNav';
import { loadWords } from '../data/load';
import type { WordEntry, WordsData } from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, stopPlayback, useAudioManifest } from '../lib/audio';
import { hasSpeechSynthesis } from '../lib/speak';
import { countLearned, countStarted, selectDeck } from '../lib/words';
import { useWords } from '../store/words';

type Direction = 'lt' | 'ru';
type Exit = 'left' | 'right';

const DIRECTION_KEY = 'ltk-words-direction';
const SWIPE_THRESHOLD = 70;

const TAP_SLOP = 10;

const FLICK_DISTANCE = 32;
const FLICK_VELOCITY = 0.45;

function readDirection(): Direction {
  try {
    return localStorage.getItem(DIRECTION_KEY) === 'ru' ? 'ru' : 'lt';
  } catch {
    return 'lt';
  }
}

interface Session {
  deck: WordEntry[];
  size: number;
}

interface DeckProps {
  words: WordEntry[];
  direction: Direction;
  onChangeDirection: (value: Direction) => void;
  onRestart: () => void;
}

function WordsDeck({ words, direction, onChangeDirection, onRestart }: DeckProps) {
  const t = useT();
  const answerWord = useWords((s) => s.answer);

  const [session, setSession] = useState<Session>(() => {
    const deck = selectDeck(words, useWords.getState().states);
    return { deck, size: deck.length };
  });
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [repeats, setRepeats] = useState<Record<string, number>>({});
  const [flipped, setFlipped] = useState(false);
  const [exiting, setExiting] = useState<Exit | null>(null);
  const [dx, setDx] = useState(0);

  const [shownDirection, setShownDirection] = useState(direction);
  if (shownDirection !== direction) {
    setShownDirection(direction);
    setFlipped(false);
  }

  const drag = useRef<{
    x: number;
    y: number;
    active: boolean;
    pointerId: number;
    startedAt: number;
  } | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioManifest = useAudioManifest('words');

  useEffect(() => {
    return () => {
      audio.current?.pause();
      audio.current = null;
      stopPlayback();
    };
  }, []);

  const current = session.deck[0];
  const finished = session.deck.length === 0;
  const answered = Object.keys(results).length;
  const known = Object.values(results).filter(Boolean).length;

  const judge = (knownAnswer: boolean) => {
    if (!current || exiting) return;
    const word = current;
    const requeue = !knownAnswer && (repeats[word.id] ?? 0) < 1;
    answerWord(word, knownAnswer);
    setResults((prev) => ({ ...prev, [word.id]: knownAnswer }));
    setExiting(knownAnswer ? 'right' : 'left');
    window.setTimeout(() => {
      setSession((prev) => {
        const deck = prev.deck.slice(1);
        if (requeue && deck.length) deck.splice(Math.min(4, deck.length), 0, word);
        return { ...prev, deck };
      });
      if (requeue) setRepeats((prev) => ({ ...prev, [word.id]: (prev[word.id] ?? 0) + 1 }));
      setFlipped(false);
      setExiting(null);
    }, 180);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!current || exiting || finished) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        judge(true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        judge(false);
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        setFlipped((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const playWord = (word: WordEntry) => {
    if (!word.audio) {
      audio.current?.pause();
      playLt(word.lt, findAudio(audioManifest, word.lt));
      return;
    }
    stopPlayback();
    if (!audio.current) audio.current = new Audio();
    const player = audio.current;
    const src = word.audio;
    if (player.src !== new URL(src, window.location.href).href) player.src = src;
    void player.play().catch(() => undefined);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (exiting || !event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      active: false,
      pointerId: event.pointerId,
      startedAt: performance.now(),
    };
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      drag.current = null;
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.pointerId) return;
    const deltaX = event.clientX - state.x;
    const deltaY = event.clientY - state.y;
    if (!state.active && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
      state.active = true;
    }
    if (state.active) setDx(deltaX);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    drag.current = null;
    if (!state || event.pointerId !== state.pointerId) return;
    const deltaX = event.clientX - state.x;
    const deltaY = event.clientY - state.y;
    const elapsed = Math.max(1, performance.now() - state.startedAt);
    setDx(0);
    if (state.active) {
      const distance = Math.abs(deltaX);
      const flick = distance >= FLICK_DISTANCE && distance / elapsed >= FLICK_VELOCITY;
      if (distance >= SWIPE_THRESHOLD || flick) judge(deltaX > 0);
    } else if (Math.hypot(deltaX, deltaY) <= TAP_SLOP) {
      setFlipped((value) => !value);
    }
  };

  const onPointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current && event.pointerId !== drag.current.pointerId) return;
    drag.current = null;
    setDx(0);
  };

  if (finished) {
    return (
      <div className="words__summary">
        <h2 className="words__summary-title">{t('wordsDoneTitle')}</h2>
        <p className="words__summary-line words__summary-line--ok">
          {t('wordsDoneKnown', { n: known, total: session.size })}
        </p>
        <p className="words__summary-line words__summary-line--bad">
          {t('wordsDoneUnknown', { n: session.size - known })}
        </p>
        <div className="words__summary-actions">
          <button type="button" className="btn" onClick={onRestart}>
            {t('wordsAgain')}
          </button>
          <Link className="btn btn--ghost" to="/">
            {t('backToCourse')}
          </Link>
        </div>
      </div>
    );
  }

  if (!current) return <div className="center">{t('loading')}</div>;

  const front = direction === 'lt' ? current.lt : current.tr;
  const back = direction === 'lt' ? current.tr : current.lt;

  return (
    <>
      <div className="words__meta">
        <div className="words__direction" role="group" aria-label={t('wordsTitle')}>
          <button
            type="button"
            className={direction === 'lt' ? 'is-active' : ''}
            onClick={() => onChangeDirection('lt')}
          >
            LT → RU
          </button>
          <button
            type="button"
            className={direction === 'ru' ? 'is-active' : ''}
            onClick={() => onChangeDirection('ru')}
          >
            RU → LT
          </button>
        </div>
        <span className="words__counter">
          {t('wordsCounter', { index: answered + 1, total: session.size })}
        </span>
      </div>

      <div className="words__stage">
        <div
          key={current.id}
          className={`words__drag ${exiting ? 'is-exiting' : ''} ${dx ? 'is-dragging' : ''}`}
          style={{
            transform: exiting
              ? `translateX(${exiting === 'right' ? '115%' : '-115%'}) rotate(${
                  exiting === 'right' ? 14 : -14
                }deg)`
              : `translateX(${dx}px) rotate(${dx / 30}deg)`,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <div className={`words__card ${flipped ? 'is-flipped' : ''}`}>
            <div className="words__face words__face--front">
              <span className="words__word" lang={direction === 'lt' ? 'lt' : undefined}>
                {front}
              </span>
              {(current.audio || hasSpeechSynthesis() || findAudio(audioManifest, current.lt)) && (
                <button
                  type="button"
                  className="words__audio"
                  aria-label={t('wordsListen')}
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    playWord(current);
                  }}
                >
                  <Volume2 size={18} strokeWidth={2.2} />
                </button>
              )}
              <span className="words__hint">{t('wordsFlipHint')}</span>
            </div>
            <div className="words__face words__face--back">
              <span className="words__word" lang={direction === 'lt' ? undefined : 'lt'}>
                {back}
              </span>
            </div>
          </div>
        </div>

        <div
          className="words__swipe words__swipe--left"
          style={{ opacity: Math.min(1, Math.max(0, -dx / SWIPE_THRESHOLD)) }}
          aria-hidden="true"
        >
          ← {t('wordsDontKnow')}
        </div>
        <div
          className="words__swipe words__swipe--right"
          style={{ opacity: Math.min(1, Math.max(0, dx / SWIPE_THRESHOLD)) }}
          aria-hidden="true"
        >
          {t('wordsKnow')} →
        </div>
      </div>

      <div className="words__actions">
        <button
          type="button"
          className="btn words__btn words__btn--bad"
          onClick={() => judge(false)}
        >
          ← {t('wordsDontKnow')}
        </button>
        <button
          type="button"
          className="btn words__btn words__btn--good"
          onClick={() => judge(true)}
        >
          {t('wordsKnow')} →
        </button>
      </div>
    </>
  );
}

export function WordsScreen() {
  const t = useT();
  const nav = useNavigate();
  const { lesson, category } = useParams<{ lesson?: string; category?: string }>();
  const init = useWords((s) => s.init);
  const ready = useWords((s) => s.ready);
  const states = useWords((s) => s.states);
  const resetAll = useWords((s) => s.resetAll);

  const [data, setData] = useState<WordsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState<Direction>(readDirection);
  const [round, setRound] = useState(0);

  useEffect(() => {
    void init();
    loadWords()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [init]);

  const categories = data?.categories ?? [];
  const activeCategory =
    category && categories.some((item) => item.id === category) ? category : null;
  const activeLesson = lesson ?? null;
  const currentCategory = categories.find((item) => item.id === activeCategory);

  const pool = useMemo(() => {
    const words = data?.words ?? [];
    if (activeCategory) return words.filter((word) => word.category === activeCategory);
    if (activeLesson) return words.filter((word) => word.lessons.includes(activeLesson));
    return words;
  }, [data, activeCategory, activeLesson]);

  const started = countStarted(pool, states);
  const learned = countLearned(pool, states);
  const total = pool.length;

  const changeDirection = (value: Direction) => {
    setDirection(value);
    try {
      localStorage.setItem(DIRECTION_KEY, value);
    } catch {
      void 0;
    }
  };

  const openCategory = (id: string) => {
    void nav(id === 'all' ? '/words' : `/words/category/${id}`);
  };

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu words">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">
                {currentCategory
                  ? currentCategory.titleRu
                  : activeLesson
                    ? t('wordsLessonTitle', { n: Number(activeLesson) })
                    : t('wordsTitle')}
              </h1>
              <p className="words__sub">{activeLesson ? t('wordsLessonSub') : t('wordsSub')}</p>
            </div>
            <div className="hero__stats">
              <ProgressRing
                value={started}
                total={total}
                size={76}
                stroke={4}
                label={t('wordsProgressLabel', { done: started, total })}
              />
              <div className="hero__stats-copy">
                <span className="hero__count">{t('progressCount', { done: started, total })}</span>
                <span className="hero__caption">{t('wordsDoneCaption')}</span>
                {learned > 0 && (
                  <span className="hero__note">{t('wordsLearnedLabel', { n: learned })}</span>
                )}
                {started > 0 && (
                  <button
                    type="button"
                    className="hero__reset"
                    onClick={() => {
                      if (!window.confirm(t('wordsResetConfirm'))) return;
                      resetAll();
                      setRound((value) => value + 1);
                    }}
                  >
                    {t('wordsReset')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body words__body">
        {!data || !ready ? (
          <div className="center">{t('loading')}</div>
        ) : (
          <>
            {activeLesson ? (
              <Link className="words__back" to="/words">
                ← {t('wordsBackToCards')}
              </Link>
            ) : (
              <div className="words__filters">
                <div className="words__filter-row" role="group" aria-label={t('wordsCategories')}>
                  <span className="words__filter-label">{t('wordsCategories')}</span>
                  <div className="words__chips">
                    <button
                      type="button"
                      className={`words__chip ${!activeCategory ? 'is-active' : ''}`}
                      aria-pressed={!activeCategory}
                      onClick={() => openCategory('all')}
                    >
                      {t('wordsAll')}
                    </button>
                    {categories.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={item.titleLt}
                        className={`words__chip ${activeCategory === item.id ? 'is-active' : ''}`}
                        aria-pressed={activeCategory === item.id}
                        onClick={() => openCategory(item.id)}
                      >
                        <span aria-hidden="true">{item.icon}</span>
                        {item.titleRu}
                        <small>{item.count}</small>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {pool.length === 0 ? (
              <div className="center">{t('wordsEmpty')}</div>
            ) : (
              <WordsDeck
                key={`${activeCategory ?? activeLesson ?? 'all'}-${round}`}
                words={pool}
                direction={direction}
                onChangeDirection={changeDirection}
                onRestart={() => setRound((value) => value + 1)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
