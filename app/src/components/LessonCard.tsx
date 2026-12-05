import { Link } from 'react-router-dom';
import type { ExtraSummary, LessonSummary } from '../data/types';
import { useT } from '../i18n';
import { ProgressRing } from './ProgressRing';

const KIND_KEY = {
  crossword: 'kindCrossword',
  flashcards: 'kindFlashcards',
  findWords: 'kindFindWords',
} as const;

interface LessonCardProps {
  lesson: LessonSummary;
  extrasBySlug: Map<string, ExtraSummary>;
  seen: number;
  startChapter: number;
  hasProgress: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onResetLesson: () => void;
}

export function LessonCard({
  lesson,
  extrasBySlug,
  seen,
  startChapter,
  hasProgress,
  open,
  onToggle,
  onClose,
  onResetLesson,
}: LessonCardProps) {
  const t = useT();
  const total = lesson.chapters.length;
  const complete = total > 0 && seen >= total;

  return (
    <article className={`card${complete ? ' is-complete' : ''}`} data-lesson-menu={lesson.id}>
      <div className="card__head">
        <ProgressRing
          value={seen}
          total={total}
          label={t('lessonProgress', { done: seen, total })}
          className="card__badge"
        >
          <span className="card__num">{lesson.id}</span>
        </ProgressRing>
        <div>
          <h2 className="card__title">{lesson.title}</h2>
          {lesson.subtitle && <p className="card__sub">{lesson.subtitle}</p>}
        </div>
      </div>

      <div className="card__acts">
        <Link className="btn btn--primary" to={`/lesson/${lesson.id}/${startChapter}`}>
          {t('openLesson')}
        </Link>
        <button
          type="button"
          className="card__more"
          aria-label={t('moreActions')}
          title={t('moreActions')}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={onToggle}
        >
          ⋯
        </button>

        {open && (
          <div className="card__menu" role="menu" aria-label={t('moreActions')}>
            {lesson.extras.map((slug) => {
              const extra = extrasBySlug.get(slug);
              if (!extra) return null;
              const key = KIND_KEY[extra.kind as keyof typeof KIND_KEY];
              return (
                <Link key={slug} to={`/extra/${slug}`} role="menuitem" onClick={onClose}>
                  {key ? t(key) : extra.title}
                </Link>
              );
            })}
            <Link to={`/words/${lesson.id}`} role="menuitem" onClick={onClose}>
              {t('lessonCards')}
            </Link>
            {lesson.dict && (
              <a
                href={`/pdf/${lesson.dict}`}
                target="_blank"
                rel="noreferrer noopener"
                role="menuitem"
                onClick={onClose}
              >
                {t('dictionary')}
              </a>
            )}
            {hasProgress && (
              <button
                type="button"
                role="menuitem"
                className="card__menu-danger"
                onClick={onResetLesson}
              >
                {t('resetLesson')}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
