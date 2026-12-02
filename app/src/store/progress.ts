import { create } from 'zustand';
import { db } from './db';

export interface BlockResult {
  score: number;
  total: number;
  at: number;
}

export interface BlockDraft {
  v: 1;
  total: number;
  value: unknown;
}

export interface LastVisit {
  lessonId: string;
  chapter: number;
}

interface ProgressData {
  visited: Record<string, number[]>;
  results: Record<string, BlockResult>;
  drafts: Record<string, BlockDraft>;
  last: LastVisit | null;
}

interface SavedProgress {
  visited?: Record<string, number | number[]>;
  results?: Record<string, BlockResult>;
  drafts?: Record<string, BlockDraft>;
  last?: LastVisit | null;
}

const EMPTY: ProgressData = { visited: {}, results: {}, drafts: {}, last: null };

interface ProgressState extends ProgressData {
  ready: boolean;
  init: () => Promise<void>;
  markChapter: (lessonId: string, chapterIndex: number) => void;
  setResult: (blockId: string, score: number, total: number) => void;
  saveDraft: (blockId: string, total: number, value: unknown) => void;
  clearResult: (blockId: string) => void;
  resetLesson: (lessonId: string, extraSlugs: string[]) => void;
  reset: () => void;
}

export function isLessonKey(key: string, lessonId: string, extraSlugs: string[]): boolean {
  return key.startsWith(`${lessonId}/`) || extraSlugs.some((slug) => key === `extra:${slug}`);
}

function persist(data: ProgressData) {
  void db()
    .then((database) => database.put('progress', data, 'state'))
    .catch(() => undefined);
}

let timer: ReturnType<typeof setTimeout> | null = null;

function persistNow() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const state = useProgress.getState();
  if (!state.ready) return;
  persist({
    visited: state.visited,
    results: state.results,
    drafts: state.drafts,
    last: state.last,
  });
}

function persistLater() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const state = useProgress.getState();
    if (!state.ready) return;
    persist({
      visited: state.visited,
      results: state.results,
      drafts: state.drafts,
      last: state.last,
    });
  }, 250);
}

function chapters(value: number | number[] | undefined): number[] {
  if (Array.isArray(value)) return [...new Set(value)].sort((a, b) => a - b);
  if (typeof value !== 'number') return [];
  return Array.from({ length: value + 1 }, (_, index) => index);
}

function merge(saved: SavedProgress | undefined): ProgressData {
  const current = useProgress.getState();
  const visited: Record<string, number[]> = {};
  for (const [id, value] of Object.entries(saved?.visited ?? {})) visited[id] = chapters(value);
  for (const [id, list] of Object.entries(current.visited)) {
    visited[id] = chapters([...(visited[id] ?? []), ...list]);
  }
  return {
    visited,
    results: { ...(saved?.results ?? {}), ...current.results },
    drafts: { ...(saved?.drafts ?? {}), ...current.drafts },
    last: current.last ?? saved?.last ?? null,
  };
}

let initPromise: Promise<void> | null = null;

export const useProgress = create<ProgressState>((set, get) => ({
  ...EMPTY,
  ready: false,
  init: () => {
    if (get().ready) return Promise.resolve();
    initPromise ??= (async () => {
      let saved: SavedProgress | undefined;
      try {
        const database = await db();
        saved = (await database.get('progress', 'state')) as SavedProgress | undefined;
      } catch {
        saved = undefined;
      }
      const merged = merge(saved);
      set({ ...merged, ready: true });
      persist(merged);
    })();
    return initPromise;
  },
  markChapter: (lessonId, chapterIndex) => {
    const list = get().visited[lessonId] ?? [];
    const seen = list.includes(chapterIndex);
    const last = get().last;
    if (seen && last?.lessonId === lessonId && last.chapter === chapterIndex) return;
    const visited = seen
      ? get().visited
      : { ...get().visited, [lessonId]: [...list, chapterIndex].sort((a, b) => a - b) };
    set({ visited, last: { lessonId, chapter: chapterIndex } });
    if (get().ready) persistNow();
  },
  setResult: (blockId, score, total) => {
    const results = { ...get().results, [blockId]: { score, total, at: Date.now() } };
    set({ results });
    if (get().ready) persistNow();
  },
  saveDraft: (blockId, total, value) => {
    const draft: BlockDraft = { v: 1, total, value };
    const drafts = { ...get().drafts, [blockId]: draft };
    set({ drafts });
    if (get().ready) persistLater();
  },
  clearResult: (blockId) => {
    const results = { ...get().results };
    const drafts = { ...get().drafts };
    if (!(blockId in results) && !(blockId in drafts)) return;
    delete results[blockId];
    delete drafts[blockId];
    set({ results, drafts });
    if (get().ready) persistNow();
  },
  resetLesson: (lessonId, extraSlugs) => {
    const visited = { ...get().visited };
    const results: Record<string, BlockResult> = {};
    const drafts: Record<string, BlockDraft> = {};
    for (const [key, value] of Object.entries(get().results)) {
      if (!isLessonKey(key, lessonId, extraSlugs)) results[key] = value;
    }
    for (const [key, value] of Object.entries(get().drafts)) {
      if (!isLessonKey(key, lessonId, extraSlugs)) drafts[key] = value;
    }
    delete visited[lessonId];
    const last = get().last?.lessonId === lessonId ? null : get().last;
    set({ visited, results, drafts, last });
    if (get().ready) persistNow();
  },
  reset: () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    set({ ...EMPTY });
    void db()
      .then((database) => database.delete('progress', 'state'))
      .catch(() => undefined);
  },
}));
