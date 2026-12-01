import { create } from 'zustand';
import { db } from './db';

export interface BlockResult {
  score: number;
  total: number;
  at: number;
}

/** Снимок ответов задания, чтобы после перезагрузки оно открылось как было. */
export interface BlockDraft {
  v: 1;
  total: number;
  value: unknown;
}

interface ProgressData {
  visited: Record<string, number>; // lessonId -> plus loin chapitre ouvert
  results: Record<string, BlockResult>;
  drafts: Record<string, BlockDraft>;
}

const EMPTY: ProgressData = { visited: {}, results: {}, drafts: {} };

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

/** Ключ задания принадлежит уроку: `01/c4/b10` или `extra:01-...`. */
export function isLessonKey(key: string, lessonId: string, extraSlugs: string[]): boolean {
  return key.startsWith(`${lessonId}/`) || extraSlugs.some((slug) => key === `extra:${slug}`);
}

function persist(data: ProgressData) {
  void db()
    .then((database) => database.put('progress', data, 'state'))
    .catch(() => undefined);
}

let timer: ReturnType<typeof setTimeout> | null = null;

/** Немедленная запись текущего состояния (отменяет отложенную). */
function persistNow() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const state = useProgress.getState();
  if (!state.ready) return;
  persist({ visited: state.visited, results: state.results, drafts: state.drafts });
}

/** Запись с задержкой: черновики обновляются на каждый ввод. */
function persistLater() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const state = useProgress.getState();
    if (!state.ready) return;
    persist({ visited: state.visited, results: state.results, drafts: state.drafts });
  }, 250);
}

/** Слияние сохранённого с тем, что успели отметить до загрузки базы. */
function merge(saved: ProgressData | undefined): ProgressData {
  const current = useProgress.getState();
  const visited = { ...(saved?.visited ?? {}) };
  for (const [id, chapter] of Object.entries(current.visited)) {
    visited[id] = Math.max(visited[id] ?? -1, chapter);
  }
  return {
    visited,
    results: { ...(saved?.results ?? {}), ...current.results },
    drafts: { ...(saved?.drafts ?? {}), ...current.drafts },
  };
}

let initPromise: Promise<void> | null = null;

export const useProgress = create<ProgressState>((set, get) => ({
  ...EMPTY,
  ready: false,
  init: () => {
    if (get().ready) return Promise.resolve();
    initPromise ??= (async () => {
      let saved: ProgressData | undefined;
      try {
        const database = await db();
        saved = (await database.get('progress', 'state')) as ProgressData | undefined;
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
    const visited = { ...get().visited };
    if ((visited[lessonId] ?? -1) < chapterIndex) {
      visited[lessonId] = chapterIndex;
      set({ visited });
      if (get().ready) persistNow();
    }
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
    set({ visited, results, drafts });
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
