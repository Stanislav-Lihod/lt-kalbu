import { NavLink } from 'react-router-dom';
import { useT } from '../i18n';

/** Вкладки разделов: курсы и карточки слов. */
export function SectionNav() {
  const t = useT();
  return (
    <nav className="section-nav" aria-label={t('sectionNav')}>
      <NavLink
        to="/"
        end
        className={({ isActive }) => `section-nav__item ${isActive ? 'is-active' : ''}`}
      >
        {t('sectionCourses')}
      </NavLink>
      <NavLink
        to="/words"
        className={({ isActive }) => `section-nav__item ${isActive ? 'is-active' : ''}`}
      >
        {t('sectionWords')}
      </NavLink>
    </nav>
  );
}
