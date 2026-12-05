import { createContext, useContext } from 'react';
import type { BookSupport } from '../data/types';

export type RuMode = 'auto' | 'always' | 'hide';

export const RU_KEY = 'book:ru';

export const RU_ORDER: RuMode[] = ['auto', 'always', 'hide'];

export function readRuMode(): RuMode {
  try {
    const value = localStorage.getItem(RU_KEY);
    if (value === 'always' || value === 'hide' || value === 'auto') return value;
  } catch {
    void 0;
  }
  return 'auto';
}

export interface RuState {
  mode: RuMode;
  showRu: boolean;
  showTasks: boolean;
  next: () => void;
}

export const RuContext = createContext<RuState>({
  mode: 'auto',
  showRu: true,
  showTasks: true,
  next: () => undefined,
});

export function resolveRu(
  mode: RuMode,
  support: BookSupport,
): {
  showRu: boolean;
  showTasks: boolean;
} {
  if (support === 'none') return { showRu: false, showTasks: false };
  const showRu = mode === 'always' ? true : mode === 'hide' ? false : support === 'full';
  const showTasks =
    showRu || (mode === 'auto' && (support === 'full' || support === 'instructions'));
  return { showRu, showTasks };
}

export function useRu(): RuState {
  return useContext(RuContext);
}
