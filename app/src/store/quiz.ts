import { create } from 'zustand';
import { db } from './db';

interface QuizProgress {
  best: number;
  attempts: number;
  mistakes: number[];
}

const EMPTY: QuizProgress = { best: 0, attempts: 0, mistakes: [] };

interface QuizState extends QuizProgress {
  ready: boolean;
  init: () => Promise<void>;
  record: (correct: number, mistakeIds: number[], clearedIds: number[]) => void;
  reset: () => void;
}

export const useQuizProgress = create<QuizState>((set, get) => ({
  ...EMPTY,
  ready: false,
  init: async () => {
    if (get().ready) return;
    try {
      const database = await db();
      const saved = (await database.get('quiz', 'state')) as QuizProgress | undefined;
      set({ ...(saved ?? EMPTY), ready: true });
    } catch {
      set({ ready: true });
    }
  },
  record: (correct, mistakeIds, clearedIds) => {
    const state = get();
    const mistakes = [...new Set([...state.mistakes, ...mistakeIds])].filter(
      (id) => !clearedIds.includes(id),
    );
    const next: QuizProgress = {
      best: Math.max(state.best, correct),
      attempts: state.attempts + 1,
      mistakes,
    };
    set(next);
    void db()
      .then((database) => database.put('quiz', next, 'state'))
      .catch(() => undefined);
  },
  reset: () => {
    set({ ...EMPTY });
    void db()
      .then((database) => database.delete('quiz', 'state'))
      .catch(() => undefined);
  },
}));
