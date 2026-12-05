import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useT } from '../i18n';
import { sectionLinks } from '../lib/sections';

export function SectionNav() {
  const t = useT();
  const { pathname } = useLocation();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nav = scrollRef.current;
      const active = nav?.querySelector<HTMLElement>('.section-nav__item.is-active');
      if (!nav || !active) return;
      const navRect = nav.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const left =
        nav.scrollLeft + activeRect.left - navRect.left - (nav.clientWidth - activeRect.width) / 2;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nav.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <nav className="section-nav" aria-label={t('sectionNav')}>
      <div className="section-nav__scroll" ref={scrollRef}>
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
