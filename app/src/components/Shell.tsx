import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';

export function Shell() {
  const t = useT();
  const nav = useNavigate();
  const { pathname } = useLocation();
  // Главная и карточки слов сами рисуют шапку с вкладками разделов.
  const isMenu = pathname === '/' || pathname === '/words' || pathname.startsWith('/words/');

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
