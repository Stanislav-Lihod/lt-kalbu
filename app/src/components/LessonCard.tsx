import { Link } from 'react-router-dom';
import type { ExtraSummary, LessonSummary } from '../data/types';
import { useT } from '../i18n';

const KIND_KEY = {
  crossword: 'kindCrossword',
  flashcards: 'kindFlashcards',
  findWords: 'kindFindWords',
} as const;

interface LessonCardProps {
  lesson: LessonSummary;
  extrasBySlug: Map<string, ExtraSummary>;
  done: boolean;
  open: boolean;
  onToggle: () => void;
}

export function LessonCard({ lesson, extrasBySlug, done, open, onToggle }: LessonCardProps) {
  const t = useT();

  return (
    <article className="card" data-lesson-menu={lesson.id}>
      <div className="card__head">
        <span className="card__num">{lesson.id}</span>
        <div>
          <h2 className="card__title">{lesson.title}</h2>
          {lesson.subtitle && <p className="card__sub">{lesson.subtitle}</p>}
        </div>
      </div>

      <div className="card__acts">
        <Link className="btn btn--primary" to={`/lesson/${lesson.id}`}>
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
                <Link key={slug} to={`/extra/${slug}`} role="menuitem">
                  {key ? t(key) : extra.title}
                </Link>
              );
            })}
            {lesson.dict && (
              <a
                href={`/pdf/${lesson.dict}`}
                target="_blank"
                rel="noreferrer noopener"
                role="menuitem"
              >
                {t('dictionary')}
              </a>
            )}
          </div>
        )}
      </div>

      {done && <span className="card__done">✓ {t('done')}</span>}
    </article>
  );
}
