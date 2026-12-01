import type { CourseIndex, ExtraContent, Lesson, QuizData, WordsData } from './types';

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
  return loadJSON<WordsData>('/course/words.json');
}
