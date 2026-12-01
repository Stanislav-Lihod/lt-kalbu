import { create } from 'zustand';
import type { WordEntry } from '../data/types';
import { dueAt, nextBox, type WordState, type WordStates } from '../lib/words';
import { db } from './db';

interface WordsStore {
  ready: boolean;
  states: WordStates;
  init: () => Promise<void>;
  answer: (word: WordEntry, known: boolean) => void;
  resetAll: () => void;
  resetLesson: (lessonId: string) => void;
}

function write(id: string, state: WordState) {
  void db()
    .then((database) => database.put('words', state, id))
    .catch(() => undefined);
}

let initPromise: Promise<void> | null = null;

export const useWords = create<WordsStore>((set, get) => ({
  ready: false,
  states: {},
  init: () => {
    if (get().ready) return Promise.resolve();
    initPromise ??= (async () => {
      let states: WordStates;
      try {
        const database = await db();
        const keys = (await database.getAllKeys('words')) as string[];
        const values = (await database.getAll('words')) as WordState[];
        states = Object.fromEntries(keys.map((key, i) => [key, values[i] as WordState]));
      } catch {
        states = {};
      }
      set({ states, ready: true });
    })();
    return initPromise;
  },
  answer: (word, known) => {
    const previous = get().states[word.id];
    const now = Date.now();
    const box = nextBox(previous?.box ?? 0, known);
    const state: WordState = {
      box,
      due: dueAt(box, now),
      seen: (previous?.seen ?? 0) + 1,
      correct: (previous?.correct ?? 0) + (known ? 1 : 0),
      wrong: (previous?.wrong ?? 0) + (known ? 0 : 1),
      at: now,
      lessons: word.lessons,
    };
    set({ states: { ...get().states, [word.id]: state } });
    write(word.id, state);
  },
  resetAll: () => {
    set({ states: {} });
    void db()
      .then((database) => database.clear('words'))
      .catch(() => undefined);
  },
  resetLesson: (lessonId) => {
    const states = { ...get().states };
    const removed = Object.keys(states).filter((id) => states[id]?.lessons.includes(lessonId));
    if (!removed.length) return;
    for (const id of removed) delete states[id];
    set({ states });
    void db()
      .then((database) => Promise.all(removed.map((id) => database.delete('words', id))))
      .catch(() => undefined);
  },
}));
