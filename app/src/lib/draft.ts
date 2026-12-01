import { useEffect } from 'react';
import { useProgress } from '../store/progress';

/** Сохранённые ответы задания, если они подходят к текущей версии данных. */
export function useRestoredDraft<T>(blockId: string, total: number): T | null {
  const draft = useProgress((s) => s.drafts[blockId]);
  if (!draft || draft.v !== 1 || draft.total !== total) return null;
  return draft.value as T;
}

/**
 * Пишет снимок ответов в прогресс. Значение сравнивается по JSON, чтобы
 * эффект не срабатывал на каждый рендер с новым объектом.
 */
export function useDraftSaver(blockId: string, total: number, value: unknown) {
  const saveDraft = useProgress((s) => s.saveDraft);
  const json = JSON.stringify(value);
  useEffect(() => {
    saveDraft(blockId, total, JSON.parse(json) as unknown);
  }, [saveDraft, blockId, total, json]);
}
