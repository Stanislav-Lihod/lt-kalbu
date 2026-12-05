import { googleTranslateUrl } from '../lib/textWords';
import { useT } from '../i18n';

interface TextWordProps {
  lt: string;
  ru: string | null;
  active: boolean;
  onToggle: () => void;
}

export function TextWord({ lt, ru, active, onToggle }: TextWordProps) {
  const t = useT();
  const label = ru ? `${lt} — ${ru}` : lt;

  return (
    <button
      type="button"
      className={`word ${active ? 'word--active' : ''}`}
      onClick={onToggle}
      title={label}
      aria-label={label}
      aria-expanded={active}
    >
      {active && (
        <span className={`word__tip ${ru ? '' : 'word__tip--fallback'}`} role="status">
          {ru ?? (
            <>
              <span>{t('textsNoTranslation')}</span>
              <a
                className="word__link"
                href={googleTranslateUrl(lt)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
              >
                {t('textsGoogle')}
              </a>
            </>
          )}
        </span>
      )}
      <span className="word__text">{lt}</span>
    </button>
  );
}
