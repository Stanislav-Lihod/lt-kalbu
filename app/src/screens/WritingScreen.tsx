import { Check, Eye, EyeOff, Save, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ProfileFacts } from '../components/ProfileFacts';
import { SectionNav } from '../components/SectionNav';
import { loadWriting } from '../data/load';
import type { WritingData, WritingTask } from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, stopPlayback, useAudioManifest } from '../lib/audio';
import { hasSpeechSynthesis } from '../lib/speak';
import { readJSON, writeJSON } from '../lib/storage';
import { analyzeWriting, splitWords } from '../lib/writing';

const DRAFTS_KEY = 'ltk:writing:drafts';
const DONE_KEY = 'ltk:writing:done';
const CUSTOM_KEY = 'ltk:writing:custom';
const CUSTOM_ID = 'custom';

interface CustomTask {
  brief: string;
  model: string;
}

export function WritingScreen() {
  const t = useT();
  const [data, setData] = useState<WritingData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [custom, setCustom] = useState<CustomTask | null>(() =>
    readJSON<CustomTask | null>(CUSTOM_KEY, null),
  );
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(DRAFTS_KEY, {}),
  );
  const [done, setDone] = useState<Record<string, boolean>>(() =>
    readJSON<Record<string, boolean>>(DONE_KEY, {}),
  );
  const [customOpen, setCustomOpen] = useState(false);
  const [customBrief, setCustomBrief] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [activeId, setActiveId] = useState('');
  const [showRu, setShowRu] = useState(false);
  const audioManifest = useAudioManifest('writing');

  useEffect(() => () => stopPlayback(), []);

  useEffect(() => {
    let cancelled = false;
    loadWriting()
      .then((loaded) => {
        if (cancelled) return;
        setData(loaded);
        setActiveId(loaded.tasks[0]?.id ?? '');
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tasks = useMemo<WritingTask[]>(() => {
    const base = data?.tasks ?? [];
    if (!custom?.brief.trim()) return base;
    return [
      ...base,
      {
        id: CUSTOM_ID,
        emoji: '✍️',
        titleRu: t('writingCustom'),
        topic: 'Savo užduotis',
        brief: custom.brief,
        points: [],
        modelLt: custom.model,
        modelRu: '',
      },
    ];
  }, [data, custom, t]);

  const task = tasks.find((item) => item.id === activeId) ?? tasks[0] ?? null;
  const modelAudio = task ? findAudio(audioManifest, task.modelLt) : undefined;
  const noVoice = !hasSpeechSynthesis() && !modelAudio;
  const text = task ? (drafts[task.id] ?? '') : '';
  const report = useMemo(() => analyzeWriting(text, task?.modelLt ?? ''), [text, task?.modelLt]);
  const doneCount = Object.values(done).filter(Boolean).length;

  const setText = (value: string) => {
    if (!task) return;
    const next = { ...drafts, [task.id]: value };
    setDrafts(next);
    writeJSON(DRAFTS_KEY, next);
  };

  const toggleDone = () => {
    if (!task) return;
    const next = { ...done, [task.id]: !done[task.id] };
    setDone(next);
    writeJSON(DONE_KEY, next);
  };

  const openCustom = () => {
    setCustomBrief(custom?.brief ?? '');
    setCustomModel(custom?.model ?? '');
    setCustomOpen(true);
  };

  const saveCustom = () => {
    if (!customBrief.trim()) return;
    const next = { brief: customBrief, model: customModel };
    setCustom(next);
    writeJSON(CUSTOM_KEY, next);
    setCustomOpen(false);
    setActiveId(CUSTOM_ID);
  };

  const removeCustom = () => {
    setCustom(null);
    writeJSON(CUSTOM_KEY, null);
    setActiveId(data?.tasks[0]?.id ?? '');
  };

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu wri">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('writingTitle')}</h1>
              <p className="games__sub">{t('writingSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {!data || !task ? (
          <div className="center">{t('loading')}</div>
        ) : (
          <>
            <ProfileFacts />

            <div className="wri__tabs" role="group" aria-label={t('writingTitle')}>
              {tasks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`wri__tab ${item.id === task.id ? 'is-active' : ''}`}
                  aria-pressed={item.id === task.id}
                  onClick={() => {
                    setActiveId(item.id);
                    setShowRu(false);
                  }}
                >
                  {item.emoji} {item.titleRu}
                </button>
              ))}
              <button type="button" className="wri__tab wri__tab--new" onClick={openCustom}>
                ➕ {t('writingCustom')}
              </button>
            </div>

            {customOpen && (
              <div className="wri__custom">
                <div className="wri__custom-head">
                  <strong>{t('writingCustom')}</strong>
                  <button
                    type="button"
                    className="wri__icon"
                    onClick={() => setCustomOpen(false)}
                    aria-label={t('writingClose')}
                  >
                    <X size={16} />
                  </button>
                </div>
                <label>
                  <span>{t('writingCustomBrief')}</span>
                  <textarea
                    value={customBrief}
                    onChange={(event) => setCustomBrief(event.target.value)}
                    rows={3}
                  />
                </label>
                <label>
                  <span>{t('writingCustomModel')}</span>
                  <textarea
                    value={customModel}
                    onChange={(event) => setCustomModel(event.target.value)}
                    rows={3}
                  />
                </label>
                <div className="wri__custom-actions">
                  <button type="button" className="wri__btn wri__btn--primary" onClick={saveCustom}>
                    <Save size={15} />
                    {t('writingSave')}
                  </button>
                  {custom?.brief && (
                    <button type="button" className="wri__btn" onClick={removeCustom}>
                      {t('writingDelete')}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="wri__grid">
              <article className="wri__card wri__card--task">
                <h2 className="wri__card-title">
                  {task.emoji} {task.topic}
                </h2>
                <p className="wri__brief">{task.brief}</p>
                {task.points.length > 0 && (
                  <ul className="wri__points">
                    {task.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
                <div className="wri__starter">
                  <span>{t('writingStarter')}</span>
                  <strong>{data.starters[task.id] ?? 'Parašykite žinutę…'}</strong>
                </div>
              </article>

              <article className="wri__card wri__card--model">
                <div className="wri__model-head">
                  <h2 className="wri__card-title">{t('writingModel')}</h2>
                  <div className="wri__model-actions">
                    <button
                      type="button"
                      className="wri__icon"
                      onClick={() => playLt(task.modelLt, modelAudio)}
                      aria-label={t('writingListen')}
                    >
                      <Volume2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="wri__btn wri__btn--ghost"
                      onClick={() => setShowRu((value) => !value)}
                      aria-pressed={showRu}
                    >
                      {showRu ? <EyeOff size={15} /> : <Eye size={15} />}
                      {showRu ? t('writingHideRu') : t('writingShowRu')}
                    </button>
                  </div>
                </div>
                <p className="wri__model-lt">{task.modelLt}</p>
                {showRu && (
                  <p className="wri__model-ru">{task.modelRu || t('writingNoTranslation')}</p>
                )}
                {task.modelLt && (
                  <p className="wri__model-count">
                    {t('writingModelCount', { n: splitWords(task.modelLt).length })}
                  </p>
                )}
                {noVoice && <p className="wri__warn">{t('writingNoVoice')}</p>}
              </article>
            </div>

            <div className="wri__answer">
              <div className="wri__answer-head">
                <h2 className="wri__card-title">{t('writingAnswer')}</h2>
                <div className="wri__answer-tools">
                  <button
                    type="button"
                    className="wri__btn wri__btn--ghost"
                    onClick={() => playLt(text)}
                    disabled={!text.trim()}
                  >
                    <Volume2 size={15} />
                    {t('writingListen')}
                  </button>
                  <button
                    type="button"
                    className={`wri__btn ${done[task.id] ? 'wri__btn--done' : 'wri__btn--accent'}`}
                    onClick={toggleDone}
                    aria-pressed={Boolean(done[task.id])}
                  >
                    <Check size={15} />
                    {done[task.id] ? t('writingDoneShort') : t('writingDone')}
                  </button>
                </div>
              </div>

              <textarea
                className="wri__textarea"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={t('writingPlaceholder')}
                rows={6}
                spellCheck={false}
              />

              <div className="wri__report">
                <span className={`wri__chip ${report.countOk ? 'is-ok' : 'is-warn'}`}>
                  {t('writingWordsChip', { n: report.count })}
                  {report.countOk ? ' ✓' : ` (${t('writingNeedWords')})`}
                </span>
                <span className={`wri__chip ${report.capitalOk ? 'is-ok' : 'is-bad'}`}>
                  {report.capitalOk ? t('writingCapitalOk') : t('writingCapitalBad')}
                </span>
                <span className={`wri__chip ${report.dotOk ? 'is-ok' : 'is-bad'}`}>
                  {report.dotOk ? t('writingDotOk') : t('writingDotBad')}
                </span>
                <span className={`wri__chip ${report.russianLetters.length ? 'is-bad' : 'is-ok'}`}>
                  {report.russianLetters.length
                    ? t('writingRussian', { letters: report.russianLetters.join(' ') })
                    : t('writingNoRussian')}
                </span>
                {!report.hasDiacritics && text.trim() && (
                  <span className="wri__chip is-hint">{t('writingAddDiacritics')}</span>
                )}
                {text.trim() && (
                  <span className="wri__chip">{t('writingOverlap', { n: report.overlap })}</span>
                )}
                <span className="wri__chip">
                  {t('writingProgress', { done: doneCount, total: tasks.length })}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
