import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { BookSupport } from '../data/types';
import {
  readRuMode,
  resolveRu,
  RuContext,
  RU_KEY,
  RU_ORDER,
  type RuMode,
  type RuState,
} from '../lib/ruMode';

export function RuProvider({ support, children }: { support: BookSupport; children: ReactNode }) {
  const [mode, setMode] = useState<RuMode>(readRuMode);

  const next = useCallback(() => {
    setMode((current) => {
      const value = RU_ORDER[(RU_ORDER.indexOf(current) + 1) % RU_ORDER.length] ?? 'auto';
      try {
        localStorage.setItem(RU_KEY, value);
      } catch {
        void 0;
      }
      return value;
    });
  }, []);

  const value = useMemo<RuState>(() => {
    const { showRu, showTasks } = resolveRu(mode, support);
    return { mode, showRu, showTasks, next };
  }, [mode, support, next]);

  return <RuContext.Provider value={value}>{children}</RuContext.Provider>;
}
