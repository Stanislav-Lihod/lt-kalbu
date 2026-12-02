import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AudioBlock, ImageBlock, LinkBlock, TableBlock, TextBlock } from '../../data/types';
import { useModal } from '../../lib/useModal';

export function TextView({ block }: { block: TextBlock }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: block.params.text }} />;
}

export function ImageView({ block }: { block: ImageBlock }) {
  const [open, setOpen] = useState(false);
  useModal(open, () => setOpen(false));
  const src = block.params.file?.path;
  if (!src) return null;
  const alt = block.params.alt ?? '';
  return (
    <>
      <figure className="fig">
        <img src={src} alt={alt} loading="lazy" onClick={() => setOpen(true)} />
      </figure>
      {open &&
        createPortal(
          <div className="lightbox" onClick={() => setOpen(false)}>
            <img src={src} alt={alt} />
          </div>,
          document.body,
        )}
    </>
  );
}

const SPEEDS = [0.75, 1, 1.25] as const;

export function AudioView({ block }: { block: AudioBlock }) {
  const src = block.params.files?.[0]?.path;
  const ref = useRef<HTMLAudioElement>(null);
  const [speed, setSpeed] = useState<number>(1);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  if (!src) return null;

  return (
    <div className="audio-box">
      <audio
        ref={ref}
        src={src}
        controls
        preload="none"
        onLoadedMetadata={() => {
          if (ref.current) ref.current.playbackRate = speed;
        }}
      />
      <div className="audio-box__speeds">
        {SPEEDS.map((value) => (
          <button
            key={value}
            type="button"
            className={value === speed ? 'is-active' : ''}
            onClick={() => setSpeed(value)}
          >
            {value}×
          </button>
        ))}
      </div>
    </div>
  );
}

export function TableView({ block }: { block: TableBlock }) {
  return (
    <div
      className="prose block--table"

      dangerouslySetInnerHTML={{ __html: block.params.text }}
    />
  );
}

export function LinkView({ block }: { block: LinkBlock }) {
  const widget = block.params.linkWidget;
  if (!widget?.url) return null;
  const href = `${widget.protocol ?? 'https://'}${widget.url}`;
  return (
    <a className="link-card" href={href} target="_blank" rel="noreferrer noopener">
      ↗ {block.params.title || widget.url}
    </a>
  );
}
