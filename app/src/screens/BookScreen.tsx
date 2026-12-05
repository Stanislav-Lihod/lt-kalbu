import { ArrowRight, BookOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionNav } from '../components/SectionNav';
import { loadBookIndex } from '../data/load';
import type { BookIndex, BookLessonSummary } from '../data/types';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';

function startChapter(lesson: BookLessonSummary, seen: number[]): number {
  const index = lesson.chapters.findIndex((_, chapter) => !seen.includes(chapter));
  return index < 0 ? 0 : index;
}

export function BookScreen() {
  const t = useT();
  const [index, setIndex] = useState<BookIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const visited = useProgress((state) => state.visited);
  const init = useProgress((state) => state.init);

  useEffect(() => {
    void init();
    loadBookIndex()
      .then(setIndex)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [init]);

  const ready = useMemo(
    () => (index?.lessons ?? []).filter((lesson) => lesson.status === 'ready'),
    [index],
  );

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!index) return <div className="center">{t('loading')}</div>;

  const nextLesson =
    ready.find((lesson) => (visited[lesson.id]?.length ?? 0) < lesson.chapterCount) ?? ready[0];
  const nextChapter = nextLesson ? startChapter(nextLesson, visited[nextLesson.id] ?? []) : 0;
  const doneChapters = ready.reduce(
    (sum, lesson) => sum + Math.min(lesson.chapterCount, visited[lesson.id]?.length ?? 0),
    0,
  );
  const totalChapters = ready.reduce((sum, lesson) => sum + lesson.chapterCount, 0);

  return (
    <div className="menu book">
      <header className="book-hero">
        <div className="wrap">
          <div className="book-hero__inner">
            <div className="book-hero__art">
              <img src={nextLesson?.cover ?? '/book/media/01-cover.webp'} alt="" />
            </div>
            <div className="book-hero__copy">
              <p className="book-eyebrow">{t('bookEyebrow')}</p>
              <h1 className="book-hero__title">{index.source.title}</h1>
              <p className="book-hero__authors">{index.source.authors}</p>
              <p className="book-hero__sub">{t('bookSub')}</p>
              {ready.length ? (
                <p className="book-hero__progress">
                  {t('bookProgress', { done: doneChapters, total: totalChapters })}
                </p>
              ) : null}
              {nextLesson ? (
                <div className="book-hero__acts">
                  <Link className="btn btn--primary" to={`/book/${nextLesson.id}/${nextChapter}`}>
                    <BookOpen size={18} />
                    {t('bookOpenChapter', { n: nextLesson.number })}
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="wrap book-hero__nav">
          <SectionNav />
        </div>
      </header>

      <div className="wrap book-body">
        <h2 className="book-section-title">{t('bookChapters')}</h2>
        <div className="book-list">
          {index.lessons.map((lesson) => {
            const seen = visited[lesson.id] ?? [];
            const done = Math.min(lesson.chapterCount, seen.length);
            const isReady = lesson.status === 'ready';
            const percent = lesson.chapterCount ? (done / lesson.chapterCount) * 100 : 0;
            return (
              <article key={lesson.id} className={`book-card${isReady ? ' is-ready' : ' is-soon'}`}>
                <div className="book-card__num" aria-hidden="true">
                  {lesson.number}
                </div>
                <div className="book-card__body">
                  <h3 className="book-card__title">
                    <span lang="lt">{lesson.title}</span>
                  </h3>
                  <p className="book-card__sub">{lesson.subtitle}</p>
                  {isReady ? (
                    <>
                      <p className="book-card__meta">
                        {t('bookChapterCount', { n: lesson.chapterCount })} ·{' '}
                        {t('bookBlockCount', { n: lesson.blockCount })}
                      </p>
                      <div className="progress-line">
                        <i style={{ width: `${percent}%` }} />
                      </div>
                    </>
                  ) : (
                    <p className="book-card__meta">{t('bookSoon')}</p>
                  )}
                </div>
                {isReady ? (
                  <Link
                    className="btn btn--small book-card__act"
                    to={`/book/${lesson.id}/${startChapter(lesson, seen)}`}
                  >
                    {done ? t('bookContinueShort') : t('bookOpenShort')}
                    <ArrowRight size={16} />
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
        <p className="book-source">{t('bookSource')}</p>
      </div>
    </div>
  );
}
