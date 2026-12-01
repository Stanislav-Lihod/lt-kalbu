import { useMemo, useState } from 'react';
import type { DragTextBlock } from '../../data/types';
import { normalizeAnswer as normalize } from '../../lib/blanks';
import { parseDragText } from '../../lib/dragText';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useT } from '../../i18n';
import { useProgress } from '../../store/progress';
import { useDragSource } from '../dnd/useDragSource';

interface DragTextDraft {
  placed: Record<number, number>;
  checked: boolean;
}

export function DragTextView({ block }: { block: DragTextBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const parsed = useMemo(() => parseDragText(block.params.textField ?? ''), [block]);

  const gapCount = parsed.answers.length;
  const restored = useRestoredDraft<DragTextDraft>(block.id, gapCount);
  const [placed, setPlaced] = useState<Record<number, number>>(restored?.placed ?? {}); // trou -> puce
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, gapCount, { placed, checked });

  const usedChips = new Set(Object.values(placed));
  const bank = Array.from({ length: gapCount }, (_, i) => i).filter((i) => !usedChips.has(i));

  const onPointerDown = useDragSource({
    onDrop: (chipId, targetId) => {
      if (targetId === null) return;
      put(Number(chipId), Number(targetId));
      setSelected(null);
    },
    onTap: (chipId) => {
      if (selected === Number(chipId)) {
        setSelected(null);
        return;
      }
      setSelected(Number(chipId));
    },
  });

  function put(chipId: number, gapIndex: number) {
    if (!Number.isInteger(gapIndex)) return;
    setChecked(false);
    setPlaced((prev) => {
      const next: Record<number, number> = {};
      for (const [gap, chip] of Object.entries(prev)) {
        const g = Number(gap);
        if (chip !== chipId && g !== gapIndex) next[g] = chip;
      }
      next[gapIndex] = chipId;
      return next;
    });
  }

  function gapClass(gapIndex: number): string {
    const chip = placed[gapIndex];
    if (chip === undefined) return '';
    const text = parsed.answers[chip]?.[0] ?? '';
    const ok = (parsed.answers[gapIndex] ?? []).some((a) => normalize(a) === normalize(text));
    if (!checked) return 'is-filled';
    return ok ? 'is-correct' : 'is-wrong';
  }

  function check() {
    let score = 0;
    for (const [gap, chip] of Object.entries(placed)) {
      const text = parsed.answers[chip]?.[0] ?? '';
      if ((parsed.answers[Number(gap)] ?? []).some((a) => normalize(a) === normalize(text)))
        score++;
    }
    setChecked(true);
    setResult(block.id, score, gapCount);
  }

  const score = Object.entries(placed).filter(([gap, chip]) => {
    const text = parsed.answers[chip]?.[0] ?? '';
    return (parsed.answers[Number(gap)] ?? []).some((a) => normalize(a) === normalize(text));
  }).length;

  return (
    <div className="ex dnd">
      {block.params.taskDescription && (
        <div
          className="ex__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
        />
      )}

      <div className="dragtext">
        {parsed.tokens.map((token, i) => {
          if (token.type === 'text') return <span key={i}>{token.value}</span>;
          const chip = placed[token.index];
          return (
            <span
              key={i}
              data-drop={token.index}
              className={`dragtext__gap ${gapClass(token.index)}`}
              onClick={() => {
                if (selected !== null) {
                  put(selected, token.index);
                  setSelected(null);
                } else if (chip !== undefined) {
                  setPlaced((prev) => {
                    const next = { ...prev };
                    delete next[token.index];
                    return next;
                  });
                  setChecked(false);
                }
              }}
            >
              {chip !== undefined ? (parsed.answers[chip]?.[0] ?? '') : ''}
            </span>
          );
        })}
      </div>

      <p className="dnd__hint">{t('tapToPlace')}</p>

      <div className="dnd__bank dnd__bank--wrap">
        {bank.map((chipId) => (
          <button
            key={chipId}
            type="button"
            className={`dnd__item ${selected === chipId ? 'is-selected' : ''}`}
            onPointerDown={(e) => onPointerDown(e, String(chipId))}
          >
            {parsed.answers[chipId]?.[0]}
          </button>
        ))}
      </div>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={check}
          disabled={!Object.keys(placed).length}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            const solution: Record<number, number> = {};
            parsed.answers.forEach((alternatives, gapIndex) => {
              const chip = parsed.answers.findIndex(
                (a, i) => !Object.values(solution).includes(i) && a[0] === alternatives[0],
              );
              if (chip >= 0) solution[gapIndex] = chip;
            });
            setPlaced(solution);
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setPlaced({});
            setSelected(null);
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${score === gapCount ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {gapCount}
        </div>
      )}
    </div>
  );
}
