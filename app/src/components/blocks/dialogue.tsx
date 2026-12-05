import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DialogueBlock } from '../../data/types';
import { useRu } from '../../lib/ruMode';
import { useT } from '../../i18n';

export function DialogueView({ block }: { block: DialogueBlock }) {
  const t = useT();
  const { showRu } = useRu();
  const { number, audio, lines } = block.params;
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const pause = () => setPlaying(false);
    element.addEventListener('pause', pause);
    element.addEventListener('ended', pause);
    return () => {
      element.removeEventListener('pause', pause);
      element.removeEventListener('ended', pause);
    };
  }, []);

  const toggle = () => {
    const element = ref.current;
    if (!element) return;
    if (element.paused) {
      void element.play();
      setPlaying(true);
    } else {
      element.pause();
    }
  };

  return (
    <article className="dialogue">
      <header className="dialogue__head">
        <span className="dialogue__num">{number}</span>
        <span className="dialogue__label">{t('bookDialogue')}</span>
        {audio ? (
          <>
            <audio ref={ref} src={audio.path} preload="none" />
            <button
              type="button"
              className="dialogue__play"
              onClick={toggle}
              aria-label={playing ? t('pause') : t('listen')}
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
              <span>{playing ? t('pause') : t('listen')}</span>
            </button>
          </>
        ) : null}
      </header>

      <div className="dialogue__lines">
        {lines.map((line, index) => (
          <div className="dialogue__line" key={`${line.speaker}-${index}`}>
            <span className="dialogue__speaker">{line.speaker}</span>
            <span className="dialogue__text">
              <span className="dialogue__lt" lang="lt">
                {line.lt}
              </span>
              {showRu && line.ru ? <span className="dialogue__ru">{line.ru}</span> : null}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}
