import { useState } from 'react';
import type { Hotspot, HotspotsBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useModal } from '../../lib/useModal';

function HotspotContent({ hotspot }: { hotspot: Hotspot }) {
  return (
    <>
      {hotspot.content.map((item, i) => {
        const audio = item.params.files?.[0]?.path ?? item.params.file?.path;
        if (item.library.startsWith('H5P.Audio') && audio) {
          return (
            <div key={i} className="audio-box">
              <audio src={audio} controls autoPlay preload="auto" />
            </div>
          );
        }
        if (item.params.text) {
          return (
            <div key={i} className="prose" dangerouslySetInnerHTML={{ __html: item.params.text }} />
          );
        }
        if (audio) {
          return (
            <div key={i} className="fig">
              <img src={audio} alt="" />
            </div>
          );
        }
        return null;
      })}
    </>
  );
}

export function HotspotsView({ block }: { block: HotspotsBlock }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  useModal(open !== null, () => setOpen(null));
  const image = block.params.image?.path;
  const question = block.params.question;
  const spots = block.params.hotspots;

  if (!image && !question) return null;
  const active = open !== null ? spots[open] : undefined;

  const sheet = active && (
    <>
      <div className="sheet-backdrop" onClick={() => setOpen(null)} />
      <div className="sheet" role="dialog">
        <div className="sheet__head">
          <h3 className="sheet__title">{active.header}</h3>
          <button type="button" className="sheet__close" onClick={() => setOpen(null)}>
            ✕
          </button>
        </div>
        <HotspotContent hotspot={active} />
      </div>
    </>
  );

  if (!image) {
    return (
      <div className="ex">
        <p className="ex__task">{question}</p>
        <div className="ex__actions">
          <button type="button" className="btn btn--ghost" onClick={() => setOpen(0)}>
            {t('showSolution')}
          </button>
        </div>
        {sheet}
      </div>
    );
  }

  return (
    <div className="ex">
      <div className="hotspots">
        <img src={image} alt={block.params.image?.alt ?? ''} loading="lazy" />
        {spots.map((spot, i) => (
          <button
            key={i}
            type="button"
            className="hotspot"
            style={{ left: `${spot.position.x}%`, top: `${spot.position.y}%` }}
            onClick={() => setOpen(i)}
            aria-label={spot.header ?? `+${i + 1}`}
          >
            +
          </button>
        ))}
      </div>

      {sheet}

      <p className="dnd__hint">
        {spots.length} · {t('open')}
      </p>
    </div>
  );
}
