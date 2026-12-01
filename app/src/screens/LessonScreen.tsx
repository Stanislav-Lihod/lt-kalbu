import { useEffect, useMemo, useState } from 'react';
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

      <nav className="chapter-nav">
        {lesson.chapters.map((item, i) => (
          <button
            key={i}
            type="button"
            className={`chapter-nav__item ${i === chapterIndex ? 'is-active' : ''}`}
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
