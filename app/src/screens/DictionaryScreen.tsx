import { ChevronLeft, List, Pencil, Puzzle, Layers, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MatchBoard } from '../components/MatchBoard';
import { SectionNav } from '../components/SectionNav';
import { WordCards } from '../components/WordCards';
import { WriteWords } from '../components/WriteWords';
import { loadDictionaryBook, loadDictionaryIndex } from '../data/load';
import type {
  DictionaryBookData,
  DictionaryBookMeta,
  DictionaryEntry,
  DictionaryIndexData,
  DictionaryPart,
  DictionarySection,
  DictionaryTheme,
} from '../data/types';
import { useT } from '../i18n';
import { findAudio, playLt, useAudioManifest } from '../lib/audio';

function isGroup(entry: DictionaryEntry): entry is DictionaryEntry & { kind: 'group' } {
  return 'kind' in entry && entry.kind === 'group';
}

function countEntries(entries: DictionaryEntry[]): number {
  return entries.filter((entry) => !isGroup(entry)).length;
}

function countPart(part: DictionaryPart): number {
  return part.themes.reduce((sum, theme) => sum + theme.words.length, 0);
}

function WordList({
  entries,
  getAudio,
}: {
  entries: DictionaryEntry[];
  getAudio: (text: string) => string | undefined;
}) {
  const t = useT();

  return (
    <ul className="dict__list">
      {entries.map((entry, index) => {
        if (isGroup(entry)) {
          return (
            <li key={`group-${index}`} className="dict__group">
              {entry.lt} <span>{entry.ru}</span>
            </li>
          );
        }
        return (
          <li key={`${entry.lt}-${index}`} className="dict__row">
            <div className="dict__row-main">
              <span className="dict__lt">{entry.lt}</span>
              {entry.g && <span className="dict__tag">{entry.g}</span>}
              <span className="dict__ru">{entry.ru}</span>
              {entry.f && (
                <span className="dict__forms">
                  {t('dictForms')}: {entry.f}
                </span>
              )}
            </div>
            <button
              type="button"
              className="dict__audio"
              onClick={() => playLt(entry.lt, getAudio(entry.lt))}
              aria-label={t('dictListen')}
            >
              <Volume2 size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function BookCard({ book }: { book: DictionaryBookMeta }) {
  const t = useT();

  return (
    <Link className={`dict__book dict__book--${book.tone}`} to={`/dictionary/${book.id}`}>
      <span className="dict__book-nr">{book.nr}</span>
      <span className="dict__book-title">{book.titleRu}</span>
      <span className="dict__book-lt">{book.titleLt}</span>
      <span className="dict__book-sub">{book.subtitleLt}</span>
      <span className="dict__book-meta">
        {book.wordCount} {t('dictWords')}
        {book.year ? ` · ${book.year}` : ''}
      </span>
      <span className="dict__book-go">{t('dictOpen')} →</span>
    </Link>
  );
}

function Shelf({ books }: { books: DictionaryBookMeta[] }) {
  const t = useT();

  return (
    <>
      <p className="dict__sub">{t('dictSub')}</p>
      <p className="dict__note">{t('dictShelfNote')}</p>
      <div className="dict__shelf">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </>
  );
}

function SectionView({
  book,
  section,
  getAudio,
}: {
  book: DictionaryBookData;
  section: DictionarySection;
  getAudio: (text: string) => string | undefined;
}) {
  const t = useT();
  const entries = section.words;

  return (
    <>
      <Link className="dict__back" to={`/dictionary/${book.id}`}>
        <ChevronLeft size={16} />
        {book.titleRu}
      </Link>
      <div className="dict__head">
        <h2 className="dict__title">
          {section.nr}. {section.titleLt}
        </h2>
        <p className="dict__meta">
          {section.shortRu} · {countEntries(entries)} {t('dictWords')}
        </p>
      </div>
      <WordList entries={entries} getAudio={getAudio} />
    </>
  );
}

function ThemeView({
  book,
  part,
  theme,
  getAudio,
}: {
  book: DictionaryBookData;
  part: DictionaryPart;
  theme: DictionaryTheme;
  getAudio: (text: string) => string | undefined;
}) {
  const t = useT();
  const [mode, setMode] = useState<'list' | 'cards' | 'pairs' | 'write'>('list');
  const modes = [
    { id: 'list', label: t('dictModeList'), icon: List },
    { id: 'cards', label: t('dictModeCards'), icon: Layers },
    { id: 'pairs', label: t('dictModePairs'), icon: Puzzle },
    { id: 'write', label: t('dictModeWrite'), icon: Pencil },
  ] as const;

  const title = theme.title || part.title;

  return (
    <>
      <Link className="dict__back" to={`/dictionary/${book.id}/${part.id}`}>
        <ChevronLeft size={16} />
        {part.title}
      </Link>
      <div className="dict__head">
        <h2 className="dict__title">
          {theme.nr ? `${theme.nr}. ` : ''}
          {title}
        </h2>
        <p className="dict__meta">
          {part.title} · {theme.words.length} {t('dictWords')}
        </p>
      </div>

      <div className="dict__modes" role="group" aria-label={t('dictThemeWords')}>
        {modes.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`dict__mode ${mode === item.id ? 'is-active' : ''}`}
              aria-pressed={mode === item.id}
              onClick={() => setMode(item.id)}
            >
              <Icon size={15} />
              {item.label}
            </button>
          );
        })}
      </div>

      {mode === 'list' && <WordList entries={theme.words} getAudio={getAudio} />}
      {mode === 'cards' && <WordCards words={theme.words} audioFor={getAudio} />}
      {mode === 'pairs' && <MatchBoard words={theme.words} />}
      {mode === 'write' && <WriteWords words={theme.words} audioFor={getAudio} />}
    </>
  );
}

function BookSections({ book }: { book: DictionaryBookData }) {
  const t = useT();
  const sections = book.sections ?? [];

  return (
    <div className="dict__units">
      {sections.map((section) => (
        <Link key={section.id} className="dict__unit" to={`/dictionary/${book.id}/${section.id}`}>
          <span className="dict__unit-nr">{section.nr}</span>
          <span className="dict__unit-main">
            <span className="dict__unit-title">{section.titleLt}</span>
            <span className="dict__unit-sub">{section.shortRu}</span>
          </span>
          <span className="dict__unit-count">
            {countEntries(section.words)} {t('dictWords')}
          </span>
        </Link>
      ))}
    </div>
  );
}

function BookParts({ book }: { book: DictionaryBookData }) {
  const t = useT();
  const parts = book.parts ?? [];

  return (
    <div className="dict__units">
      {parts.map((part) => (
        <Link key={part.id} className="dict__unit" to={`/dictionary/${book.id}/${part.id}`}>
          <span className="dict__unit-main">
            <span className="dict__unit-title">{part.title}</span>
            <span className="dict__unit-sub">
              {part.themes.length} {t('dictThemes')}
            </span>
          </span>
          <span className="dict__unit-count">
            {countPart(part)} {t('dictWords')}
          </span>
        </Link>
      ))}
    </div>
  );
}

function PartView({ book, part }: { book: DictionaryBookData; part: DictionaryPart }) {
  const t = useT();

  return (
    <>
      <Link className="dict__back" to={`/dictionary/${book.id}`}>
        <ChevronLeft size={16} />
        {book.titleRu}
      </Link>
      <div className="dict__head">
        <h2 className="dict__title">{part.title}</h2>
        <p className="dict__meta">
          {part.themes.length} {t('dictThemes')} · {countPart(part)} {t('dictWords')}
        </p>
      </div>
      <div className="dict__units">
        {part.themes.map((theme) => (
          <Link
            key={theme.id}
            className="dict__unit"
            to={`/dictionary/${book.id}/${part.id}/${theme.id}`}
          >
            <span className="dict__unit-main">
              <span className="dict__unit-title">
                {theme.nr ? `${theme.nr}. ` : ''}
                {theme.title || part.title}
              </span>
              <span className="dict__unit-sub">
                {theme.words.length} {t('dictWords')}
              </span>
            </span>
            <span className="dict__unit-go">→</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export function DictionaryScreen() {
  const t = useT();
  const { bookId, partId, themeId } = useParams<{
    bookId?: string;
    partId?: string;
    themeId?: string;
  }>();
  const [index, setIndex] = useState<DictionaryIndexData | null>(null);
  const [book, setBook] = useState<DictionaryBookData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioManifest = useAudioManifest(bookId ? `dictionary-${bookId}` : '');
  const getAudio = useMemo(() => (text: string) => findAudio(audioManifest, text), [audioManifest]);

  useEffect(() => {
    let cancelled = false;
    loadDictionaryIndex()
      .then((loaded) => {
        if (!cancelled) setIndex(loaded);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!bookId) return undefined;
    let cancelled = false;
    loadDictionaryBook(bookId)
      .then((loaded) => {
        if (!cancelled) setBook(loaded);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  const meta = useMemo(
    () => index?.books.find((item) => item.id === bookId) ?? null,
    [index, bookId],
  );

  const content = useMemo(() => {
    if (!book || !bookId) return null;
    if (!partId) {
      return book.kind === 'lessons' ? <BookSections book={book} /> : <BookParts book={book} />;
    }
    if (book.kind === 'lessons') {
      const section = book.sections?.find((item) => item.id === partId);
      return section ? <SectionView book={book} section={section} getAudio={getAudio} /> : null;
    }
    const part = book.parts?.find((item) => item.id === partId);
    if (!part) return null;
    if (!themeId) return <PartView book={book} part={part} />;
    const theme = part.themes.find((item) => item.id === themeId);
    return theme ? (
      <ThemeView
        key={`${part.id}:${theme.id}`}
        book={book}
        part={part}
        theme={theme}
        getAudio={getAudio}
      />
    ) : null;
  }, [book, bookId, partId, themeId, getAudio]);

  if (error)
    return (
      <div className="center">
        {t('error')}: {error}
      </div>
    );

  return (
    <div className="menu dict">
      <header className="hero">
        <div className="wrap">
          <div className="hero__top">
            <div>
              <h1 className="hero__title">{book ? book.titleRu : t('dictTitle')}</h1>
              {book && (
                <p className="dict__sub">
                  {book.titleLt}
                  {book.subtitleLt ? ` · ${book.subtitleLt}` : ''}
                </p>
              )}
            </div>
          </div>
          <SectionNav />
        </div>
      </header>

      <div className="wrap menu__body">
        {!index ? (
          <div className="center">{t('loading')}</div>
        ) : !bookId ? (
          <Shelf books={index.books} />
        ) : !meta ? (
          <div className="center">{t('dictNotFound')}</div>
        ) : !book || book.id !== bookId ? (
          <div className="center">{t('loading')}</div>
        ) : (
          <>
            {!partId && (
              <Link className="dict__back" to="/dictionary">
                <ChevronLeft size={16} />
                {t('dictBackShelf')}
              </Link>
            )}
            {!partId && (
              <p className="dict__meta">
                {book.wordCount} {t('dictWords')}
                {book.kind === 'lessons'
                  ? ` · ${book.sections?.length ?? 0} ${t('dictBookSections')}`
                  : ` · ${book.parts?.length ?? 0} ${t('dictParts')} · ${book.themeCount ?? 0} ${t('dictThemes')}`}
              </p>
            )}
            {content ?? <div className="center">{t('dictNotFound')}</div>}
          </>
        )}
      </div>
    </div>
  );
}
