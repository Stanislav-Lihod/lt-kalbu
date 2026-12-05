import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Images, Volume2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { SectionNav } from '../components/SectionNav';
import { loadPictures } from '../data/load';
import type { PictureTopic, PictureVariant, PicturesData } from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, stopPlayback, useAudioManifest } from '../lib/audio';

const examTopics = new Set([6, 7, 8, 9, 10, 11, 19, 20, 21, 22, 23, 24, 25, 26, 27]);

interface BlockProps {
  title: string;
  variant: string;
  action?: ReactNode;
  children: ReactNode;
}

function PictureBlock({ title, variant, action, children }: BlockProps) {
  return (
    <section className={`pictures__block pictures__block--${variant}`}>
      <div className="pictures__block-head">
        <h4>{title}</h4>
        {action}
      </div>
      <div>{children}</div>
    </section>
  );
}

function PictureView({ topic }: { topic: PictureTopic }) {
  const t = useT();
  const [variantIndex, setVariantIndex] = useState(0);
  const audioManifest = useAudioManifest('pictures');
  const variant: PictureVariant | undefined = topic.variants[variantIndex] ?? topic.variants[0];

  if (!variant) return null;

  return (
    <article className="pictures__article">
      <div className="pictures__head">
        <h2 className="pictures__topic">
          <Images size={20} />
          {topic.nr}. {topic.title}
          <span>{examTopics.has(topic.nr) ? t('picturesExamSource') : t('picturesAiSource')}</span>
        </h2>
        {variant.label && <p className="pictures__variant-title">{variant.label}</p>}
      </div>

      {topic.variants.length > 1 && (
        <div className="pictures__variants" role="group" aria-label={t('picturesVariants')}>
          {topic.variants.map((item, index) => (
            <button
              key={item.image}
              type="button"
              className={`pictures__variant ${index === variantIndex ? 'is-active' : ''}`}
              aria-pressed={index === variantIndex}
              onClick={() => setVariantIndex(index)}
            >
              {item.label ?? `${t('picturesVariant')} ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      <div className="pictures__layout">
        <figure className="pictures__figure">
          <img
            src={variant.image}
            alt={variant.description || `${t('picturesTitle')}: ${topic.title}`}
            loading="lazy"
            decoding="async"
          />
        </figure>

        <div className="pictures__content">
          {variant.description && (
            <PictureBlock title={t('picturesDescription')} variant="description">
              <p>{variant.description}</p>
            </PictureBlock>
          )}
          {variant.answer && (
            <PictureBlock
              title={t('picturesAnswer')}
              variant="answer"
              action={
                <button
                  type="button"
                  className="audio-btn"
                  onClick={() => playLt(variant.answer, findAudio(audioManifest, variant.answer))}
                  aria-label={t('wordsListen')}
                >
                  <Volume2 size={16} />
                </button>
              }
            >
              <p>{variant.answer}</p>
            </PictureBlock>
          )}
          {variant.translation && (
            <PictureBlock title={t('picturesTranslation')} variant="translation">
              <p>{variant.translation}</p>
            </PictureBlock>
          )}
          {variant.notes.length > 0 && (
            <PictureBlock title={t('picturesNotes')} variant="notes">
              <ul>
                {variant.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </PictureBlock>
          )}
          {variant.questions.length > 0 && (
            <PictureBlock title={t('picturesQuestions')} variant="questions">
              <ul>
                {variant.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </PictureBlock>
          )}
        </div>
      </div>
    </article>
  );
}

export function PicturesScreen() {
  const t = useT();
  const nav = useNavigate();
  const { topic: topicId } = useParams<{ topic?: string }>();
  const [data, setData] = useState<PicturesData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => stopPlayback(), []);

  useEffect(() => {
    let cancelled = false;
    loadPictures()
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

  const topic = useMemo(() => {
    if (!data) return null;
    return data.topics.find((item) => item.id === topicId) ?? data.topics[0] ?? null;
  }, [data, topicId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [topic?.id]);

  const openTopic = (id: string) => {
    void nav(`/pictures/${id}`);
  };

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu pictures">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('picturesTitle')}</h1>
              <p className="pictures__sub">{t('picturesSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {!data ? (
          <div className="center">{t('loading')}</div>
        ) : !topic ? (
          <div className="center">{t('picturesNotFound')}</div>
        ) : (
          <>
            <div className="pictures__tabs" role="group" aria-label={t('picturesTitle')}>
              {data.topics.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === topic.id}
                  className={`pictures__tab ${item.id === topic.id ? 'is-active' : ''}`}
                  onClick={() => openTopic(item.id)}
                >
                  {item.nr}. {item.title}
                </button>
              ))}
            </div>
            <PictureView key={topic.id} topic={topic} />
          </>
        )}
      </div>
    </div>
  );
}
