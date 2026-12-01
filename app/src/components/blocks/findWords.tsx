import { useEffect, useMemo, useRef, useState } from 'react';
import type { FindWordsBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

type Cell = { r: number; c: number };

interface Selection {
  start: Cell;
  end: Cell;
  cells: Cell[];
  word: string;
}

interface FindWordsDraft {
  found: string[];
  checked: boolean;
}

const DIRECTIONS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];

function buildPath(start: Cell, end: Cell, size: number): Cell[] | null {
  const dr = end.r - start.r;
  const dc = end.c - start.c;
  if (dr === 0 && dc === 0) return [start];
  const len = Math.max(Math.abs(dr), Math.abs(dc));
  // ligne droite uniquement (horizontale, verticale ou diagonale)
  if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null;
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  const cells: Cell[] = [];
  for (let i = 0; i <= len; i++) {
    const r = start.r + sr * i;
    const c = start.c + sc * i;
    if (r < 0 || r >= size || c < 0 || c >= size) return null;
    cells.push({ r, c });
  }
  return cells;
}

/** Клетки всех найденных слов: нужны для подсветки после перезагрузки. */
function cellsOf(words: string[], grid: string[][], size: number): Set<string> {
  const all = new Set<string>();
  for (const word of words) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        for (const [dr, dc] of DIRECTIONS) {
          const cells: Cell[] = [];
          let ok = true;
          for (let i = 0; i < word.length; i++) {
            const rr = r + (dr ?? 0) * i;
            const cc = c + (dc ?? 0) * i;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) {
              ok = false;
              break;
            }
            cells.push({ r: rr, c: cc });
          }
          if (!ok) continue;
          if (cells.map((cell) => grid[cell.r]?.[cell.c]).join('') === word) {
            for (const cell of cells) all.add(`${cell.r}-${cell.c}`);
          }
        }
      }
    }
  }
  return all;
}

export function FindWordsView({ block }: { block: FindWordsBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const gen = block.generated;
  const size = gen?.size ?? 0;
  const grid = useMemo(() => gen?.grid ?? [], [gen]);
  const words = useMemo(() => gen?.words ?? [], [gen]);
  const restored = useRestoredDraft<FindWordsDraft>(block.id, words.length);

  const [found, setFound] = useState<string[]>(restored?.found ?? []);
  const [foundCells, setFoundCells] = useState<Set<string>>(
    () => new Set(restored ? cellsOf(restored.found, grid, size) : []),
  );
  const [selection, setSelection] = useState<Selection | null>(null);
  const [checked, setChecked] = useState(restored?.checked ?? false);
  const dragging = useRef(false);
  useDraftSaver(block.id, words.length, { found, checked });

  useEffect(() => {
    const stop = () => {
      dragging.current = false;
    };
    window.addEventListener('pointercancel', stop);
    return () => window.removeEventListener('pointercancel', stop);
  }, []);

  const task = block.params.taskDescription ? (
    <div
      className="ex__task prose"
      dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
    />
  ) : null;

  if (!gen || !size) {
    return (
      <div className="ex">
        {task}
        <p>{block.params.wordList}</p>
      </div>
    );
  }

  const cellFromPoint = (x: number, y: number): Cell | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const target = el?.closest<HTMLElement>('[data-rc]');
    if (!target) return null;
    const [r, c] = (target.dataset.rc ?? '').split('-').map(Number);
    if (r === undefined || c === undefined) return null;
    return { r, c };
  };

  const update = (start: Cell, end: Cell) => {
    const cells = buildPath(start, end, size);
    if (!cells) return;
    const word = cells.map((cell) => grid[cell.r]?.[cell.c] ?? '').join('');
    setSelection({ start, end, cells, word });
  };

  const start = (cell: Cell) => {
    dragging.current = true;
    update(cell, cell);
  };

  const finish = () => {
    dragging.current = false;
    const current = selection;
    setSelection(null);
    if (!current || current.cells.length < 2) return;
    const word = current.word;
    const reversed = [...word].reverse().join('');
    const match = words.find((w) => !found.includes(w) && (w === word || w === reversed));
    if (!match) return;
    setFound((prev) => [...prev, match]);
    setFoundCells((prev) => {
      const next = new Set(prev);
      for (const cell of current.cells) next.add(`${cell.r}-${cell.c}`);
      return next;
    });
    setChecked(false);
  };

  const selectionKeys = new Set((selection?.cells ?? []).map((cell) => `${cell.r}-${cell.c}`));

  return (
    <div className="ex">
      {task}

      <div className="fw">
        <div
          className="fw__grid"
          style={{ ['--fw' as string]: size }}
          onPointerDown={(e) => {
            const cell = cellFromPoint(e.clientX, e.clientY);
            if (cell) start(cell);
          }}
          onPointerMove={(e) => {
            if (!dragging.current || !selection) return;
            const cell = cellFromPoint(e.clientX, e.clientY);
            if (cell) update(selection.start, cell);
          }}
          onPointerUp={finish}
          onPointerLeave={() => {
            if (dragging.current) finish();
          }}
        >
          {grid.map((row, r) =>
            row.map((letter, c) => {
              const key = `${r}-${c}`;
              const isFound = foundCells.has(key);
              const isSelected = selectionKeys.has(key);
              return (
                <div
                  key={key}
                  data-rc={key}
                  className={[
                    'fw__cell',
                    isFound ? 'is-found' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {letter}
                </div>
              );
            }),
          )}
        </div>
      </div>

      <div className="fw__words">
        {words.map((word) => (
          <span key={word} className={`fw__word ${found.includes(word) ? 'is-found' : ''}`}>
            {word.toLocaleLowerCase('lt')}
          </span>
        ))}
      </div>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, found.length, words.length);
          }}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            const all = cellsOf(words, grid, size);
            setFound([...words]);
            setFoundCells(all);
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setFound([]);
            setFoundCells(new Set());
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${found.length === words.length ? 'is-ok' : 'is-bad'}`}>
          {found.length} {t('of')} {words.length}
        </div>
      )}
    </div>
  );
}
