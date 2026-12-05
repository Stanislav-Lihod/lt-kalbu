import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookBlockView } from '../components/BookBlockView';
import { RuProvider } from '../components/RuProvider';
import { SectionNav } from '../components/SectionNav';
import { loadBookLesson } from '../data/load';
import type { BookLesson } from '../data/types';
import { useT } from '../i18n';
import { useRu } from '../lib/ruMode';
import { useProgress } from '../store/progress';

function RuToggle() {
  const t = useT();
  const { mode, next } = useRu();
  const label =
    mode === 'auto' ? t('bookRuAuto') : mode === 'always' ? t('bookRuAlways') : t('bookRuHide');
  return (
    <button type="button" className="book-ru" onClick={next} title={t('bookRuTitle')}>
      {label}
    </button>
  );
}

function LessonBody({ lesson }: { lesson: BookLesson }) {
  const t = useT();
  const nav = useNavigate();
  const { chapter: chapterParam } = useParams();
  const { showRu } = useRu();
  const markChapter = useProgress((state) => state.markChapter);
  const navRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const chapterIndex = Math.min(
    Math.max(0, Number(chapterParam ?? 0) || 0),
    lesson.chapters.length - 1,
  );
  const chapter = lesson.chapters[chapterIndex];

  useEffect(() => {
    markChapter(lesson.id, chapterIndex);
    window.scrollTo(0, 0);
  }, [lesson.id, chapterIndex, markChapter]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const list = navRef.current;
      const active = activeRef.current;
      if (!list || !active) return;
      const listRect = list.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const left =
        list.scrollLeft +
        activeRect.left -
        listRect.left -
        (list.clientWidth - activeRect.width) / 2;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      list.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [chapterIndex]);

  const go = (next: number) => {
    void nav(`/book/${lesson.id}/${next}`);
  };

  if (!chapter) return null;

  return (
    <>
      <header className="book-hero book-hero--lesson">
        <div className="wrap">
          <Link className="book-back" to="/book">
            ← {t('bookBack')}
          </Link>
          <p className="book-eyebrow">
            {t('bookEyebrow')} · {t('bookChapter')} {lesson.number}
          </p>
          <h1 className="book-hero__title">{lesson.title}</h1>
          <p className="book-hero__authors">{lesson.subtitle}</p>
        </div>
        <div className="wrap book-hero__nav">
          <SectionNav />
        </div>
      </header>

      <div className="wrap book-lesson">
        <div className="book-lesson__bar">
          <span className="book-lesson__count">
            {t('bookChapterOf', {
              n: chapterIndex + 1,
              total: lesson.chapters.length,
            })}
          </span>
          {lesson.support === 'none' ? null : <RuToggle />}
        </div>

        <nav className="chapter-nav" aria-label={lesson.title} ref={navRef}>
          {lesson.chapters.map((item, index) => (
            <button
              key={item.title}
              type="button"
              ref={index === chapterIndex ? activeRef : null}
              className={`chapter-nav__item ${
                index === chapterIndex ? 'is-active' : index < chapterIndex ? 'is-done' : ''
              }`}
              aria-current={index === chapterIndex ? 'step' : undefined}
              onClick={() => go(index)}
            >
              {index + 1}. {item.title}
              {showRu && item.titleRu ? (
                <span className="chapter-nav__ru">{item.titleRu}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="blocks">
          {chapter.blocks.map((block) => (
            <div key={block.id} className="block">
              <BookBlockView block={block} />
            </div>
          ))}
        </div>

        <div className="lesson-footer">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => go(chapterIndex - 1)}
            disabled={chapterIndex === 0}
          >
            ← {t('previous')}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => go(chapterIndex + 1)}
            disabled={chapterIndex + 1 >= lesson.chapters.length}
          >
            {t('next')} →
          </button>
        </div>
      </div>
    </>
  );
}

export function BookLessonScreen() {
  const t = useT();
  const { id = '' } = useParams();
  const [lesson, setLesson] = useState<BookLesson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const init = useProgress((state) => state.init);
  const ready = useProgress((state) => state.ready);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    let cancelled = false;
    loadBookLesson(id)
      .then((data) => {
        if (!cancelled) setLesson(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const support = useMemo(() => lesson?.support ?? 'full', [lesson]);

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!lesson || lesson.id !== id || !ready) return <div className="center">{t('loading')}</div>;

  return (
    <RuProvider support={support}>
      <div className="menu book">
        <LessonBody lesson={lesson} />
      </div>
    </RuProvider>
  );
}
