import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LessonCard } from '../components/LessonCard';
import { SectionNav } from '../components/SectionNav';
import { loadIndex } from '../data/load';
import type { CourseIndex } from '../data/types';
import { useT } from '../i18n';
import { isLessonKey, useProgress } from '../store/progress';
import { useWords } from '../store/words';

export function MenuScreen() {
  const t = useT();
  const [index, setIndex] = useState<CourseIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const visited = useProgress((s) => s.visited);
  const results = useProgress((s) => s.results);
  const init = useProgress((s) => s.init);
  const reset = useProgress((s) => s.reset);
  const resetLesson = useProgress((s) => s.resetLesson);
  const resetWords = useWords((s) => s.resetAll);
  const resetWordsLesson = useWords((s) => s.resetLesson);

  useEffect(() => {
    void init();
    loadIndex()
      .then(setIndex)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [init]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      // Клик внутри выпадающего меню его не закрывает.
      if (target?.closest('.card__menu')) return;
      // Своя кнопка «⋯» — переключатель: иначе она закроет меню и тут же откроет.
      const more = target?.closest('.card__more');
      if (more?.closest(`[data-lesson-menu="${openMenu}"]`)) return;
      setOpenMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const extrasBySlug = useMemo(
    () => new Map((index?.extras ?? []).map((extra) => [extra.slug, extra])),
    [index],
  );

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!index) return <div className="center">{t('loading')}</div>;

  const total = index.lessons.length;
  const done = index.lessons.filter((lesson) => visited[lesson.id] !== undefined).length;

  const hasLessonProgress = (lesson: CourseIndex['lessons'][number]) =>
    visited[lesson.id] !== undefined ||
    Object.keys(results).some((key) => isLessonKey(key, lesson.id, lesson.extras));

  const resetLessonProgress = (lesson: CourseIndex['lessons'][number]) => {
    const ok = window.confirm(t('resetLessonConfirm', { title: lesson.title }));
    setOpenMenu(null);
    if (ok) {
      resetLesson(lesson.id, lesson.extras);
      resetWordsLesson(lesson.id);
    }
  };

  return (
    <div className="menu">
      <div className="flag-stripe" aria-hidden="true" />

      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('heroTitle')}</h1>
            </div>
          </div>

          <SectionNav />

          <div className="hero__progress">
            <span>{t('progressLabel', { done, total })}</span>
            <div className="bar">
              <i style={{ width: `${(done / total) * 100}%` }} />
            </div>
            {(Object.keys(visited).length > 0 || Object.keys(results).length > 0) && (
              <button
                type="button"
                className="hero__reset"
                onClick={() => {
                  if (window.confirm(t('resetConfirmCourse'))) {
                    reset();
                    resetWords();
                  }
                }}
              >
                {t('resetProgress')}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="wrap menu__body">
        <div className="cards">
          {index.lessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              extrasBySlug={extrasBySlug}
              done={visited[lesson.id] !== undefined}
              hasProgress={hasLessonProgress(lesson)}
              open={openMenu === lesson.id}
              onToggle={() => setOpenMenu(openMenu === lesson.id ? null : lesson.id)}
              onClose={() => setOpenMenu(null)}
              onResetLesson={() => resetLessonProgress(lesson)}
            />
          ))}
        </div>

        <section className="quiz-banner">
          <div>
            <h2>{t('quizTitle')}</h2>
            <p>{t('quizSub')}</p>
          </div>
          <div className="quiz-banner__acts">
            <Link className="btn btn--primary" to="/quiz">
              {t('quizGo')}
            </Link>
          </div>
        </section>

        <h3 className="menu__materials">{t('materials')}</h3>
        <div className="chips">
          <a
            className="chip"
            href="/pdf/zodynas-bendras.pdf"
            target="_blank"
            rel="noreferrer noopener"
          >
            {t('commonDict')}
          </a>
          <a className="chip" href="/pdf/gramatika.pdf" target="_blank" rel="noreferrer noopener">
            {t('grammar')}
          </a>
        </div>
      </div>
    </div>
  );
}
