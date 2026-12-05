import { NavLink } from 'react-router-dom';
import { useT } from '../i18n';
import { sectionLinks } from '../lib/sections';

export function SectionNav() {
  const t = useT();

  return (
    <nav className="section-nav" aria-label={t('sectionNav')}>
      <div className="section-nav__scroll">
        {sectionLinks.map((link) => (
          <NavLink
            key={link.id}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `section-nav__item ${isActive ? 'is-active' : ''}`}
          >
            {t(link.labelKey)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
