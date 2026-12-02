import { useEffect } from 'react';
import { useProgress } from '../store/progress';

export function useRestoredDraft<T>(blockId: string, total: number): T | null {
  const draft = useProgress((s) => s.drafts[blockId]);
  if (!draft || draft.v !== 1 || draft.total !== total) return null;
  return draft.value as T;
}

export function useDraftSaver(blockId: string, total: number, value: unknown) {
  const saveDraft = useProgress((s) => s.saveDraft);
  const json = JSON.stringify(value);
  useEffect(() => {
    saveDraft(blockId, total, JSON.parse(json) as unknown);
  }, [saveDraft, blockId, total, json]);
}
