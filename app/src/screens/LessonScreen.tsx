import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BlockView } from '../components/BlockView';
import { loadLesson } from '../data/load';
import type { Lesson } from '../data/types';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';

export function LessonScreen() {
  const t = useT();
  const { id = '', chapter: chapterParam } = useParams();
  const nav = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const markChapter = useProgress((s) => s.markChapter);
  const init = useProgress((s) => s.init);
  const ready = useProgress((s) => s.ready);
  const navRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  const chapterIndex = Math.max(0, Number(chapterParam ?? 0) || 0);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    let cancelled = false;
    loadLesson(id)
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

  useEffect(() => {
    if (lesson) markChapter(lesson.id, chapterIndex);
    window.scrollTo(0, 0);
  }, [lesson, chapterIndex, markChapter]);

  useEffect(() => {
    if (!lesson) return;
    const frame = requestAnimationFrame(() => {
      const nav = navRef.current;
      const active = activeRef.current;
      if (!nav || !active) return;
      const navRect = nav.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const left =
        nav.scrollLeft + activeRect.left - navRect.left - (nav.clientWidth - activeRect.width) / 2;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nav.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [lesson, chapterIndex]);

  const chapter = useMemo(() => lesson?.chapters[chapterIndex], [lesson, chapterIndex]);

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!lesson || lesson.id !== id || !chapter || !ready)
    return <div className="center">{t('loading')}</div>;

  const go = (next: number) => {
    void nav(`/lesson/${lesson.id}/${next}`);
  };

  return (
    <>
      <h1 className="chapter__title">{lesson.title}</h1>

      <nav className="chapter-nav" aria-label={lesson.title} ref={navRef}>
        {lesson.chapters.map((item, i) => (
          <button
            key={i}
            type="button"
            ref={i === chapterIndex ? activeRef : null}
            className={`chapter-nav__item ${
              i === chapterIndex ? 'is-active' : i < chapterIndex ? 'is-done' : ''
            }`}
            aria-current={i === chapterIndex ? 'step' : undefined}
            onClick={() => go(i)}
          >
            {i + 1}. {item.title}
          </button>
        ))}
      </nav>

      <div className="blocks">
        {chapter.blocks.map((block) => (
          <div key={block.id} className="block">
            <BlockView block={block} />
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
    </>
  );
}
