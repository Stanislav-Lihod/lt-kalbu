import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LessonCard } from '../components/LessonCard';
import { ProgressRing } from '../components/ProgressRing';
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
  const last = useProgress((s) => s.last);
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

      if (target?.closest('.card__menu')) return;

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
  const isComplete = (lesson: CourseIndex['lessons'][number]) =>
    (visited[lesson.id]?.length ?? 0) >= lesson.chapters.length;
  const done = index.lessons.filter(isComplete).length;
  const hasAny = Object.keys(visited).length > 0 || Object.keys(results).length > 0;

  const startChapter = (lesson: CourseIndex['lessons'][number]) => {
    const seenChapters = visited[lesson.id] ?? [];
    return Math.max(
      0,
      lesson.chapters.findIndex((_, chapter) => !seenChapters.includes(chapter)),
    );
  };

  const hasLessonProgress = (lesson: CourseIndex['lessons'][number]) =>
    (visited[lesson.id]?.length ?? 0) > 0 ||
    Object.keys(results).some((key) => isLessonKey(key, lesson.id, lesson.extras));

  const lastLesson = last ? index.lessons.find((lesson) => lesson.id === last.lessonId) : undefined;
  const incomplete = index.lessons.filter((lesson) => !isComplete(lesson));
  const lastIndex = lastLesson ? index.lessons.indexOf(lastLesson) : -1;
  const continueLesson =
    (lastLesson && !isComplete(lastLesson) ? lastLesson : undefined) ??
    incomplete.find((lesson) => index.lessons.indexOf(lesson) > lastIndex) ??
    incomplete[0] ??
    index.lessons[0] ??
    null;
  const continueChapter = continueLesson ? startChapter(continueLesson) : 0;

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
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <h1 className="hero__title">{t('heroTitle')}</h1>
            <div className="hero__stats">
              <ProgressRing
                value={done}
                total={total}
                size={76}
                stroke={4}
                label={t('progressLabel', { done, total })}
              />
              <div className="hero__stats-copy">
                <span className="hero__count">{t('progressCount', { done, total })}</span>
                <span className="hero__caption">{t('lessonsDone')}</span>
                {hasAny && (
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
          </div>

          <SectionNav />

          {continueLesson && (
            <section className="continue">
              <div className="continue__body">
                <p className="continue__eyebrow">
                  {t('continueLesson', { n: Number(continueLesson.id) })}
                </p>
                <h2 className="continue__title">{continueLesson.title}</h2>
                {continueLesson.subtitle && (
                  <p className="continue__sub">{continueLesson.subtitle}</p>
                )}
              </div>
              <Link
                className="btn btn--primary continue__btn"
                to={`/lesson/${continueLesson.id}/${continueChapter}`}
              >
                {t('openLesson')}
              </Link>
            </section>
          )}
        </div>
      </header>

      <div className="wrap menu__body">
        <Link className="book-promo" to="/book">
          <img className="book-promo__art" src="/book/media/01-cover.webp" alt="" />
          <div className="book-promo__copy">
            <span className="book-promo__eyebrow">{t('sectionBook')}</span>
            <h2 className="book-promo__title">{t('bookMenuTitle')}</h2>
            <p className="book-promo__sub">{t('bookMenuSub')}</p>
          </div>
          <span className="book-promo__open">{t('bookMenuOpen')} →</span>
        </Link>

        <div className="cards">
          {index.lessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              extrasBySlug={extrasBySlug}
              seen={visited[lesson.id]?.length ?? 0}
              startChapter={startChapter(lesson)}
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
