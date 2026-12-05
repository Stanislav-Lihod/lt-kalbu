import { Fragment, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpenText, MousePointerClick, Volume2 } from 'lucide-react';
import { SectionNav } from '../components/SectionNav';
import { TextWord } from '../components/TextWord';
import { loadTexts } from '../data/load';
import type { TextTopic, TextsData } from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, stopPlayback, useAudioManifest } from '../lib/audio';
import { createTranslator, tokenize } from '../lib/textWords';

interface RenderedToken {
  value: string;
  word: boolean;
  ru: string | null;
}

interface RenderedParagraph {
  id: string;
  text: string;
  tokens: RenderedToken[];
}

function TextArticle({
  topic,
  paragraphs,
  getAudio,
}: {
  topic: TextTopic;
  paragraphs: RenderedParagraph[];
  getAudio: (text: string) => string | undefined;
}) {
  const t = useT();
  const [active, setActive] = useState<string | null>(null);

  return (
    <article className="texts__article">
      <h2 className="texts__topic">
        <BookOpenText size={20} />
        {topic.titleLt} <span>— {topic.titleRu}</span>
      </h2>
      <p className="texts__hint">
        <MousePointerClick size={16} />
        {t('textsHint')}
      </p>
      <div className="texts__reader">
        {paragraphs.map((paragraph) => (
          <p key={paragraph.id} className="texts__paragraph">
            <button
              type="button"
              className="audio-btn texts__audio"
              onClick={() => playLt(paragraph.text, getAudio(paragraph.text))}
              aria-label={t('wordsListen')}
            >
              <Volume2 size={15} />
            </button>
            {paragraph.tokens.map((token, index) => {
              const key = `${paragraph.id}:${index}`;
              if (!token.word) {
                return <Fragment key={key}>{token.value}</Fragment>;
              }
              return (
                <TextWord
                  key={key}
                  lt={token.value}
                  ru={token.ru}
                  active={active === key}
                  onToggle={() => setActive((prev) => (prev === key ? null : key))}
                />
              );
            })}
          </p>
        ))}
      </div>
    </article>
  );
}

export function TextsScreen() {
  const t = useT();
  const nav = useNavigate();
  const { topic: topicId } = useParams<{ topic?: string }>();
  const [data, setData] = useState<TextsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioManifest = useAudioManifest('texts');

  useEffect(() => () => stopPlayback(), []);

  useEffect(() => {
    let cancelled = false;
    loadTexts()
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

  const topics = data?.topics ?? [];
  const topic = useMemo(() => {
    if (!data) return null;
    return data.topics.find((item) => item.id === topicId) ?? data.topics[0] ?? null;
  }, [data, topicId]);

  const translate = useMemo(() => (data ? createTranslator(data.dictionary) : null), [data]);

  const paragraphs = useMemo<RenderedParagraph[]>(() => {
    if (!topic || !translate) return [];
    return topic.paragraphs.map((paragraph) => ({
      id: paragraph.id,
      text: paragraph.lt,
      tokens: tokenize(paragraph.lt).map((token) => ({
        value: token.value,
        word: token.word,
        ru: token.word ? translate(token.value) : null,
      })),
    }));
  }, [topic, translate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [topic?.id]);

  const openTopic = (id: string) => {
    void nav(`/texts/${id}`);
  };

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu texts">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{t('textsTitle')}</h1>
              <p className="texts__sub">{t('textsSub')}</p>
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body texts__body">
        {!data ? (
          <div className="center">{t('loading')}</div>
        ) : !topic ? (
          <div className="center">{t('textsNotFound')}</div>
        ) : (
          <>
            <div className="texts__tabs" role="group" aria-label={t('textsTitle')}>
              {topics.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === topic.id}
                  className={`texts__tab ${item.id === topic.id ? 'is-active' : ''}`}
                  onClick={() => openTopic(item.id)}
                >
                  {item.nr}. {item.titleLt}
                </button>
              ))}
            </div>

            <TextArticle
              key={topic.id}
              topic={topic}
              paragraphs={paragraphs}
              getAudio={(text) => findAudio(audioManifest, text)}
            />
          </>
        )}
      </div>
    </div>
  );
}
