import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadQuiz } from '../data/load';
import type { QuizData, QuizQuestion } from '../data/types';
import { useT } from '../i18n';
import { useQuizProgress } from '../store/quiz';

type Mode = 'practice' | 'exam' | 'mistakes';
type Screen = 'start' | 'question' | 'result';

interface Answer {
  qid: number;
  chosen: number;
  correct: boolean;
}

interface ShownOption {
  label: string;
  correct: boolean;
  index: number;
}

const shuffle = <T,>(list: T[]): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
};

export function QuizScreen() {
  const t = useT();
  const { best, attempts, mistakes, init, record, reset } = useQuizProgress();

  const [data, setData] = useState<QuizData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [screen, setScreen] = useState<Screen>('start');
  const [mode, setMode] = useState<Mode>('practice');
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleA, setShuffleA] = useState(false);

  const [pool, setPool] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [locked, setLocked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    void init();
    loadQuiz()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [init]);

  const question = pool[index];
  const total = data?.questions.length ?? 0;

  const options = useMemo<ShownOption[]>(() => {
    if (!question) return [];
    const list = question.options.map((option, i) => ({
      label: option.label,
      correct: i === question.correctIndex,
      index: i,
    }));
    return shuffleA ? shuffle(list) : list;
  }, [question, shuffleA]);

  function start(nextMode: Mode) {
    if (!data) return;
    const source =
      nextMode === 'mistakes'
        ? data.questions.filter((q) => mistakes.includes(q.qid))
        : data.questions;
    if (!source.length) return;
    setMode(nextMode);
    setPool(shuffleQ ? shuffle(source) : source);
    setIndex(0);
    setAnswers([]);
    setLocked(false);
    setCorrectCount(0);
    setScreen('question');
  }

  function choose(option: ShownOption) {
    if (!question || locked) return;
    setLocked(true);
    setAnswers((prev) => [
      ...prev,
      { qid: question.qid, chosen: option.index, correct: option.correct },
    ]);
    if (option.correct) setCorrectCount((value) => value + 1);
  }

  function next() {
    if (index + 1 >= pool.length) {
      finish();
      return;
    }
    setIndex(index + 1);
    setLocked(false);
  }

  function finish() {
    const correct = correctCount;
    const wrongIds = answers.filter((a) => !a.correct).map((a) => a.qid);
    const clearedIds = answers.filter((a) => a.correct).map((a) => a.qid);
    record(correct, wrongIds, clearedIds);
    setScreen('result');
  }

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!data) return <div className="center">{t('loading')}</div>;

  if (screen === 'start') {
    const mistakeCount = data.questions.filter((q) => mistakes.includes(q.qid)).length;
    return (
      <div className="quiz">
        <h1 className="chapter__title">{t('quizStartTitle')}</h1>
        <p className="quiz__lead">{t('quizStartLead')}</p>

        <div className="quiz__modes">
          {(
            [
              ['practice', 'modePractice', 'modePracticeHint'],
              ['exam', 'modeExam', 'modeExamHint'],
              ['mistakes', 'modeMistakes', 'modeMistakesHint'],
            ] as const
          ).map(([value, title, hint]) => (
            <button
              key={value}
              type="button"
              className={`quiz__mode ${mode === value ? 'is-active' : ''}`}
              onClick={() => setMode(value)}
            >
              <b>{t(title)}</b>
              <span>{t(hint)}</span>
            </button>
          ))}
        </div>

        <div className="quiz__settings">
          <label>
            <input
              type="checkbox"
              checked={shuffleQ}
              onChange={(e) => setShuffleQ(e.target.checked)}
            />{' '}
            {t('shuffleQ')}
          </label>
          <label>
            <input
              type="checkbox"
              checked={shuffleA}
              onChange={(e) => setShuffleA(e.target.checked)}
            />{' '}
            {t('shuffleA')}
          </label>
        </div>

        <button
          type="button"
          className="btn btn--primary"
          onClick={() => start(mode)}
          disabled={mode === 'mistakes' && mistakeCount === 0}
        >
          {t('start')}
        </button>

        <p className="quiz__stats">
          {best ? `${t('best')}: ${best}/${total} · ` : ''}
          {t('attempts')}: {attempts} · {t('mistakesLeft')}
          {mistakeCount}
        </p>
        {(attempts > 0 || mistakeCount > 0) && (
          <button
            type="button"
            className="btn btn--ghost quiz__reset"
            onClick={() => {
              if (window.confirm(t('resetConfirmQuiz'))) reset();
            }}
          >
            {t('resetQuiz')}
          </button>
        )}
        <p className="quiz__stats">
          <Link to="/">{t('backToCourse')}</Link>
        </p>
      </div>
    );
  }

  if (screen === 'result') {
    const percent = Math.round((correctCount / Math.max(1, pool.length)) * 100);
    const wrong = answers.filter((a) => !a.correct);
    return (
      <div className="quiz">
        <h1 className="chapter__title">{t('resultTitle')}</h1>
        <div className="quiz__score">
          {correctCount}{' '}
          <small>
            / {pool.length} · {percent}%
          </small>
        </div>
        <p className="quiz__lead">
          {percent >= 90 ? t('great') : percent >= 60 ? t('okResult') : t('weak')}
        </p>
        <div className="quiz__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => start(mode === 'mistakes' ? 'practice' : mode)}
          >
            {t('again')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => start('mistakes')}>
            {t('retryMistakes')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setScreen('start')}>
            {t('toStart')}
          </button>
        </div>
        <div className="quiz__review">
          {wrong.length === 0 && <p className="quiz__lead">{t('allRight')}</p>}
          {wrong.map((answer) => {
            const source = data.questions.find((q) => q.qid === answer.qid);
            if (!source) return null;
            return (
              <div key={answer.qid} className="quiz__review-item">
                <div className="prose">{source.text}</div>
                <div className="quiz__mine">
                  {t('yourAnswer')}: {source.options[answer.chosen]?.label ?? '—'}
                </div>
                <div className="quiz__right">
                  {t('correctAnswer')}: {source.options[source.correctIndex]?.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="quiz">
      <div className="meta-row">
        <span>
          {t('question')} {index + 1} {t('of')} {pool.length}
        </span>
        <span>{mode === 'exam' ? '' : `${t('correctSoFar')}: ${correctCount}`}</span>
      </div>
      <div className="progress-line">
        <i style={{ width: `${(index / pool.length) * 100}%` }} />
      </div>

      <div className="prose quiz__text">{question.text}</div>

      {options.map((option, i) => {
        const state = !locked
          ? ''
          : option.correct
            ? 'is-correct'
            : answers.at(-1)?.chosen === option.index
              ? 'is-wrong'
              : '';
        return (
          <button
            key={`${option.index}-${i}`}
            type="button"
            className={`opt ${state}`}
            onClick={() => choose(option)}
            disabled={locked}
          >
            <span className="opt__mark">{i + 1}</span>
            <span>{option.label}</span>
          </button>
        );
      })}

      {locked && mode !== 'exam' && (
        <div className={`ex__result ${answers.at(-1)?.correct ? 'is-ok' : 'is-bad'}`}>
          {answers.at(-1)?.correct
            ? t('correct')
            : `${t('wrong')}. ${t('correctAnswer')}: ${question.options[question.correctIndex]?.label}`}
        </div>
      )}

      <div className="quiz__actions">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setScreen('start');
          }}
        >
          {t('quit')}
        </button>
        <button type="button" className="btn btn--primary" onClick={next} disabled={!locked}>
          {index + 1 >= pool.length ? t('resultTitle') : t('next')}
        </button>
      </div>
    </div>
  );
}
