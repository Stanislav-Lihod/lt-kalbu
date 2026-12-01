import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { VocabBlock } from '../../data/types';

export function VocabView({ block }: { block: VocabBlock }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const { title, titleTr, rows } = block.params;

  useEffect(() => {
    return () => {
      audio.current?.pause();
      audio.current = null;
    };
  }, []);

  const toggle = (index: number, src: string) => {
    if (playing === index) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.addEventListener('ended', () => setPlaying(null));
    }
    if (audio.current.src !== new URL(src, window.location.href).href) {
      audio.current.src = src;
    }
    void audio.current.play();
    setPlaying(index);
  };

  return (
    <div className="vocab">
      {title ? (
        <div className="vocab__head">
          <span className="vocab__title">{title}</span>
          {titleTr ? <span className="vocab__title-tr">{titleTr}</span> : null}
        </div>
      ) : null}
      <ul className="vocab__list">
        {rows.map((row, index) => (
          <li className="vocab__row" key={`${row.lt}-${index}`}>
            <span className="vocab__lt" lang="lt">
              {row.lt}
            </span>
            <span className="vocab__tr">{row.tr}</span>
            {row.audio ? (
              <button
                type="button"
                className="vocab__play"
                onClick={() => toggle(index, row.audio as string)}
                aria-label={playing === index ? 'Pause' : 'Play'}
              >
                {playing === index ? (
                  <Pause size={14} strokeWidth={2.4} />
                ) : (
                  <Play size={14} strokeWidth={2.4} />
                )}
              </button>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
