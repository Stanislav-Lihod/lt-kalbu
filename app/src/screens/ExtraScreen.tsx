import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BlockView } from '../components/BlockView';
import { loadExtra } from '../data/load';
import type { Block, ExtraContent } from '../data/types';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';

export function ExtraScreen() {
  const t = useT();
  const { slug = '' } = useParams();
  const init = useProgress((s) => s.init);
  const ready = useProgress((s) => s.ready);
  const [extra, setExtra] = useState<ExtraContent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    let cancelled = false;
    loadExtra(slug)
      .then((data) => {
        if (!cancelled) setExtra(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );
  if (!extra || !ready) return <div className="center">{t('loading')}</div>;

  const block: Block = {
    id: `extra:${extra.slug}`,
    kind: extra.kind,
    library: extra.library,
    params: extra.params,
    generated: extra.generated,
    title: extra.title,
  } as unknown as Block;

  return (
    <>
      <h1 className="chapter__title">{extra.title}</h1>
      <div className="blocks">
        <div className="block">
          <BlockView block={block} />
        </div>
      </div>
    </>
  );
}
