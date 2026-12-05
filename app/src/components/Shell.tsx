import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import { isMenuPath } from '../lib/sections';

export function Shell() {
  const t = useT();
  const nav = useNavigate();
  const { pathname } = useLocation();

  const isMenu = isMenuPath(pathname);

  return (
    <div className="app">
      {!isMenu && (
        <header className="header">
          <a
            className="header__back"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              void nav('/');
            }}
          >
            ←
          </a>
          <div className="header__title">{t('backToCourse')}</div>
        </header>
      )}
      {isMenu ? (
        <Outlet />
      ) : (
        <main className="main">
          <Outlet />
        </main>
      )}
    </div>
  );
}

export function NotFound() {
  const t = useT();
  return (
    <div className="center">
      {t('notFound')} · <Link to="/">{t('backToCourse')}</Link>
    </div>
  );
}
