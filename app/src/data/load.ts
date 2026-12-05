import type {
  BookIndex,
  BookLesson,
  CourseIndex,
  DictionaryBookData,
  DictionaryIndexData,
  ExtraContent,
  Lesson,
  PicturesData,
  QuizData,
  SpeakingData,
  TextsData,
  WordsData,
  WritingData,
} from './types';

const cache = new Map<string, unknown>();

async function loadJSON<T>(url: string): Promise<T> {
  const hit = cache.get(url);
  if (hit) return hit as T;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const data = (await res.json()) as T;
  cache.set(url, data);
  return data;
}

export function loadIndex(): Promise<CourseIndex> {
  return loadJSON<CourseIndex>('/course/index.json');
}

/** Контент только русский: украинский оригинал в поставку не входит. */
export function loadLesson(id: string): Promise<Lesson> {
  return loadJSON<Lesson>(`/course/${id}.json`);
}

export function loadExtra(slug: string): Promise<ExtraContent> {
  return loadJSON<ExtraContent>(`/course/extra-${slug}.json`);
}

export function loadQuiz(): Promise<QuizData> {
  return loadJSON<QuizData>('/course/quiz.json');
}

export function loadWords(): Promise<WordsData> {
  return loadJSON<WordsData>('/words.json');
}

export function loadTexts(): Promise<TextsData> {
  return loadJSON<TextsData>('/texts.json');
}

export function loadPictures(): Promise<PicturesData> {
  return loadJSON<PicturesData>('/pictures.json');
}

export function loadDictionaryIndex(): Promise<DictionaryIndexData> {
  return loadJSON<DictionaryIndexData>('/dictionary/index.json');
}

export function loadDictionaryBook(id: string): Promise<DictionaryBookData> {
  return loadJSON<DictionaryBookData>(`/dictionary/${id}.json`);
}

export function loadWriting(): Promise<WritingData> {
  return loadJSON<WritingData>('/writing.json');
}

export function loadSpeaking(): Promise<SpeakingData> {
  return loadJSON<SpeakingData>('/speaking.json');
}

export function loadBookIndex(): Promise<BookIndex> {
  return loadJSON<BookIndex>('/book/index.json');
}

export function loadBookLesson(id: string): Promise<BookLesson> {
  return loadJSON<BookLesson>(`/book/${id}.json`);
}
