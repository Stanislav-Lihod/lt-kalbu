import { useEffect, useMemo, useState } from 'react';
import { MatchBoard } from '../components/MatchBoard';
import { SectionNav } from '../components/SectionNav';
import { loadWords } from '../data/load';
import type { WordsData } from '../data/types';
import { useT } from '../i18n';

export function MatchScreen() {
  const t = useT();
  const [data, setData] = useState<WordsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');

  useEffect(() => {
    let cancelled = false;
    loadWords()
      .then((loaded) => {
        if (!cancelled) setData(loaded);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const current = data?.categories.find((item) => item.id === category) ?? null;
  const pool = useMemo(() => {
    const words = data?.words ?? [];
    const filtered = current ? words.filter((word) => word.category === current.id) : words;
    return filtered.map((word) => ({ lt: word.lt, ru: word.tr }));
  }, [data, current]);

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu match-screen">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('matchTitle')}</h1>
              <p className="games__sub">{t('matchSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {!data ? (
          <div className="center">{t('loading')}</div>
        ) : (
          <>
            <div className="games__filter" role="group" aria-label={t('matchCategory')}>
              <button
                type="button"
                className={`games__chip ${!current ? 'is-active' : ''}`}
                aria-pressed={!current}
                onClick={() => setCategory('all')}
              >
                {t('matchAll')}
                <small>{data.words.length}</small>
              </button>
              {data.categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`games__chip ${current?.id === item.id ? 'is-active' : ''}`}
                  aria-pressed={current?.id === item.id}
                  onClick={() => setCategory(item.id)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.titleRu}
                  <small>{item.count}</small>
                </button>
              ))}
            </div>

            <MatchBoard key={category} words={pool} />
          </>
        )}
      </div>
    </div>
  );
}
