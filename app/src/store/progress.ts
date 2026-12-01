import { create } from 'zustand';
import { db } from './db';

export interface BlockResult {
  score: number;
  total: number;
  at: number;
}

interface ProgressData {
  visited: Record<string, number>; // lessonId -> plus loin chapitre ouvert
  results: Record<string, BlockResult>;
}

const EMPTY: ProgressData = { visited: {}, results: {} };

interface ProgressState extends ProgressData {
  ready: boolean;
  init: () => Promise<void>;
  markChapter: (lessonId: string, chapterIndex: number) => void;
  setResult: (blockId: string, score: number, total: number) => void;
  reset: () => void;
}

function persist(data: ProgressData) {
  void db()
    .then((database) => database.put('progress', data, 'state'))
    .catch(() => undefined);
}

/** Слияние сохранённого с тем, что успели отметить до загрузки базы. */
function merge(saved: ProgressData | undefined): ProgressData {
  const current = useProgress.getState();
  const visited = { ...(saved?.visited ?? {}) };
  for (const [id, chapter] of Object.entries(current.visited)) {
    visited[id] = Math.max(visited[id] ?? -1, chapter);
  }
  return { visited, results: { ...(saved?.results ?? {}), ...current.results } };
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
      if (get().ready) persist({ visited, results: get().results });
    }
  },
  setResult: (blockId, score, total) => {
    const results = { ...get().results, [blockId]: { score, total, at: Date.now() } };
    set({ results });
    if (get().ready) persist({ visited: get().visited, results });
  },
  reset: () => {
    set({ ...EMPTY });
    void db()
      .then((database) => database.delete('progress', 'state'))
      .catch(() => undefined);
  },
}));
