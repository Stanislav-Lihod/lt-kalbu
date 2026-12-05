import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ProfileFacts } from '../components/ProfileFacts';
import { SectionNav } from '../components/SectionNav';
import { loadSpeaking } from '../data/load';
import type { SpeakingData } from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, stopPlayback, useAudioManifest } from '../lib/audio';
import { getRecognition, readTranscript, type RecognitionInstance } from '../lib/recognition';
import { hasSpeechSynthesis } from '../lib/speak';
import { readJSON, writeJSON } from '../lib/storage';

const ANSWERED_KEY = 'ltk:speaking:answered';
const NOTES_KEY = 'ltk:speaking:notes';
const ALL = 'all';

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap] as T, result[index] as T];
  }
  return result;
}

export function SpeakingScreen() {
  const t = useT();
  const [data, setData] = useState<SpeakingData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState(ALL);
  const [pos, setPos] = useState(0);
  const [shuffled, setShuffled] = useState(false);
  const [answered, setAnswered] = useState<Record<string, boolean>>(() =>
    readJSON<Record<string, boolean>>(ANSWERED_KEY, {}),
  );
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(NOTES_KEY, {}),
  );
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [rec, setRec] = useState<RecognitionInstance | null>(null);
  const Recognition = useMemo(() => getRecognition(), []);
  const audioManifest = useAudioManifest('speaking');
  const speechAvailable = hasSpeechSynthesis();

  useEffect(() => {
    let cancelled = false;
    loadSpeaking()
      .then((loaded) => {
        if (!cancelled) setData(loaded);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      rec?.abort();
      stopPlayback();
    },
    [rec],
  );

  const pool = useMemo(() => {
    const questions = data?.questions ?? [];
    if (topic === ALL) return questions;
    return questions.filter((question) => question.topicId === topic);
  }, [data, topic]);

  const order = useMemo(() => {
    const indexes = pool.map((_, index) => index);
    return shuffled ? shuffle(indexes) : indexes;
  }, [pool, shuffled]);

  const safePos = Math.min(pos, Math.max(0, pool.length - 1));
  const current = pool[order[safePos] ?? 0] ?? null;
  const currentAudio = current ? findAudio(audioManifest, current.question) : undefined;
  const currentKey = current?.question ?? '';
  const topicMeta = data?.topics.find((item) => item.id === current?.topicId) ?? null;
  const doneCount = Object.keys(answered).filter((key) => answered[key]).length;
  const note = notes[currentKey] ?? '';

  const setNote = (value: string) => {
    const next = { ...notes, [currentKey]: value };
    setNotes(next);
    writeJSON(NOTES_KEY, next);
  };

  const markAnswered = (value: boolean) => {
    const next = { ...answered };
    if (value) next[currentKey] = true;
    else delete next[currentKey];
    setAnswered(next);
    writeJSON(ANSWERED_KEY, next);
  };

  const stopMic = () => {
    rec?.stop();
    setListening(false);
  };

  const startMic = () => {
    if (!Recognition) {
      setMicError(t('speakMicUnsupported'));
      return;
    }
    stopPlayback();
    const instance = new Recognition();
    instance.lang = 'lt-LT';
    instance.interimResults = false;
    instance.maxAlternatives = 1;
    setMicError('');
    setRec(instance);
    setListening(true);
    instance.onresult = (event) => {
      const text = readTranscript(event);
      if (text) {
        const next = { ...notes, [currentKey]: text };
        setNotes(next);
        writeJSON(NOTES_KEY, next);
      }
    };
    instance.onerror = (event) => {
      setMicError(
        event.error === 'not-allowed'
          ? t('speakMicDenied')
          : t('speakMicError', { error: event.error }),
      );
      setListening(false);
    };
    instance.onend = () => setListening(false);
    try {
      instance.start();
    } catch {
      setListening(false);
      setMicError(t('speakMicUnsupported'));
    }
  };

  const go = (delta: number) => {
    stopMic();
    setPos((value) => Math.min(Math.max(value + delta, 0), pool.length - 1));
  };

  const pickTopic = (next: string) => {
    stopMic();
    setTopic(next);
    setPos(0);
  };

  const clearAll = () => {
    setAnswered({});
    setNotes({});
    writeJSON(ANSWERED_KEY, {});
    writeJSON(NOTES_KEY, {});
    setPos(0);
  };

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu spk">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('speakTitle')}</h1>
              <p className="games__sub">{t('speakSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {!data ? (
          <div className="center">{t('loading')}</div>
        ) : !current ? (
          <div className="center">{t('spellEmpty')}</div>
        ) : (
          <>
            <ProfileFacts compact />

            <div className="games__filter" role="group" aria-label={t('speakTitle')}>
              <button
                type="button"
                className={`games__chip ${topic === ALL ? 'is-active' : ''}`}
                aria-pressed={topic === ALL}
                onClick={() => pickTopic(ALL)}
              >
                🎲 {t('speakAll')}
                <small>{data.questions.length}</small>
              </button>
              {data.topics.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`games__chip ${topic === item.id ? 'is-active' : ''}`}
                  aria-pressed={topic === item.id}
                  onClick={() => pickTopic(item.id)}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  {item.titleRu}
                  <small>{item.questions.length}</small>
                </button>
              ))}
            </div>

            <div className="spk__pills">
              <span className="spk__pill">
                {t('speakQuestion', { n: safePos + 1, total: pool.length })}
              </span>
              <span className="spk__pill">{t('speakAnswered', { n: doneCount })}</span>
              <button
                type="button"
                className={`spk__small ${shuffled ? 'is-active' : ''}`}
                aria-pressed={shuffled}
                onClick={() => {
                  stopMic();
                  setShuffled((value) => !value);
                  setPos(0);
                }}
              >
                <Shuffle size={14} />
                {t('speakShuffle')}
              </button>
              <button type="button" className="spk__small" onClick={clearAll}>
                <RotateCcw size={14} />
                {t('speakClear')}
              </button>
            </div>

            <div className="spk__card">
              <span className="spk__topic">
                {topicMeta?.emoji} {topicMeta?.titleRu}
              </span>
              <p className="spk__question">{current.question}</p>
              {!currentAudio && !speechAvailable && (
                <p className="spk__warn">{t('spellNoVoice')}</p>
              )}

              <div className="spk__actions">
                <button
                  type="button"
                  className="spk__play"
                  onClick={() => playLt(current.question, currentAudio)}
                  aria-label={t('speakListen')}
                >
                  <Volume2 size={28} />
                  <span>{t('speakListen')}</span>
                </button>

                {listening ? (
                  <button type="button" className="spk__mic is-live" onClick={stopMic}>
                    <MicOff size={26} />
                    <span>{t('speakStop')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="spk__mic"
                    onClick={startMic}
                    disabled={!Recognition}
                    title={Recognition ? t('speakAnswerMic') : t('speakMicUnsupported')}
                  >
                    <Mic size={26} />
                    <span>{t('speakAnswerMic')}</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`spk__mark ${answered[currentKey] ? 'is-done' : ''}`}
                  onClick={() => markAnswered(!answered[currentKey])}
                  aria-pressed={Boolean(answered[currentKey])}
                >
                  <Check size={15} />
                  {answered[currentKey] ? t('speakMarked') : t('speakMark')}
                </button>
              </div>

              {micError && <p className="spk__err">{micError}</p>}

              <label className="spk__answer">
                <span>{t('speakAnswerLabel')}</span>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('speakPlaceholder')}
                  rows={3}
                  spellCheck={false}
                />
              </label>

              <div className="spk__nav">
                <button
                  type="button"
                  className="spk__small"
                  onClick={() => go(-1)}
                  disabled={safePos === 0}
                >
                  <ChevronLeft size={16} />
                  {t('deckPrevious')}
                </button>
                <button
                  type="button"
                  className="spk__small"
                  onClick={() => go(1)}
                  disabled={safePos >= pool.length - 1}
                >
                  {t('deckNext')}
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {!Recognition && <p className="spk__note">{t('speakNote')}</p>}
          </>
        )}
      </div>
    </div>
  );
}
