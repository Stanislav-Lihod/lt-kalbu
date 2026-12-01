import { useMemo, useRef, useState } from 'react';
import type { CrosswordBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface CrosswordDraft {
  values: string[][];
  checked: boolean;
}

/** Comparaison tolérante : casse et diacritiques ignorés (clavier sans ą/ė/ų). */
const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('lt')
    .trim();

export function CrosswordView({ block }: { block: CrosswordBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const gen = block.generated;
  const letters = (gen?.grid ?? []).flat().filter(Boolean).length;
  const restored = useRestoredDraft<CrosswordDraft>(block.id, letters);

  const [values, setValues] = useState<string[][]>(() => {
    const empty = (gen?.grid ?? []).map((row) => row.map(() => ''));
    if (!restored) return empty;
    return empty.map((row, r) => row.map((_, c) => restored.values[r]?.[c] ?? ''));
  });
  const [checked, setChecked] = useState(restored?.checked ?? false);
  const [active, setActive] = useState<number | null>(null);
  const inputs = useRef(new Map<string, HTMLInputElement | null>());
  useDraftSaver(block.id, letters, { values, checked });

  const starts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of gen?.entries ?? []) map.set(`${entry.row},${entry.col}`, entry.number);
    return map;
  }, [gen]);

  if (!gen || !gen.width || !gen.grid.length) {
    return (
      <div className="ex">
        <div
          className="prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription ?? '' }}
        />
        <ol className="cw__fallback">
          {(block.params.words ?? []).map((word, i) => (
            <li key={i}>
              {word.clue} <strong>({word.answer.length})</strong>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const { grid, width, entries } = gen;

  const focus = (row: number, col: number) => {
    inputs.current.get(`${row},${col}`)?.focus();
  };

  const step = (row: number, col: number, dr: number, dc: number) => {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= grid.length || c < 0 || c >= width) return false;
    if (!grid[r]?.[c]) return false;
    focus(r, c);
    return true;
  };

  const write = (row: number, col: number, raw: string) => {
    const char = raw.slice(-1).toLocaleUpperCase('lt');
    setValues((prev) => {
      const next = prev.map((line) => [...line]);
      if (next[row]) next[row][col] = char;
      return next;
    });
    setChecked(false);
    if (char) {
      const entry = active !== null ? entries[active] : undefined;
      if (entry?.dir === 'down') {
        if (!step(row, col, 1, 0)) step(row, col, 0, 1);
      } else if (!step(row, col, 0, 1)) {
        step(row, col, 1, 0);
      }
    }
  };

  const check = () => {
    const ok = grid.reduce(
      (sum, row, r) =>
        sum +
        row.filter((letter, c) => letter && fold(letter) === fold(values[r]?.[c] ?? '')).length,
      0,
    );
    setChecked(true);
    setResult(block.id, ok, letters);
  };

  const reveal = () => {
    setValues(grid.map((row) => row.map((letter) => letter ?? '')));
    setChecked(true);
  };

  const score = grid.reduce(
    (sum, row, r) =>
      sum + row.filter((letter, c) => letter && fold(letter) === fold(values[r]?.[c] ?? '')).length,
    0,
  );

  return (
    <div className="ex">
      {block.params.taskDescription && (
        <div
          className="ex__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
        />
      )}

      <div className="cw__scroll">
        <div className="cw" style={{ ['--cw' as string]: width }}>
          {grid.map((row, r) =>
            row.map((letter, c) => {
              if (!letter) return <div key={`${r}-${c}`} className="cw__block" />;
              const number = starts.get(`${r},${c}`);
              const value = values[r]?.[c] ?? '';
              const state = checked
                ? value
                  ? fold(value) === fold(letter)
                    ? 'is-correct'
                    : 'is-wrong'
                  : ''
                : '';
              return (
                <div key={`${r}-${c}`} className={`cw__cell ${state}`}>
                  {number !== undefined && <span className="cw__num">{number}</span>}
                  <input
                    ref={(el) => {
                      inputs.current.set(`${r},${c}`, el);
                    }}
                    value={value}
                    onChange={(e) => write(r, c, e.target.value)}
                    onFocus={() => {
                      const entry = entries.findIndex(
                        (en) =>
                          (en.dir === 'across' &&
                            en.row === r &&
                            c >= en.col &&
                            c < en.col + en.answer.length) ||
                          (en.dir === 'down' &&
                            en.col === c &&
                            r >= en.row &&
                            r < en.row + en.answer.length),
                      );
                      if (entry >= 0) setActive(entry);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !value) {
                        const entry = active !== null ? entries[active] : undefined;
                        if (entry?.dir === 'down') step(r, c, -1, 0);
                        else step(r, c, 0, -1);
                      }
                      if (e.key === 'ArrowRight') step(r, c, 0, 1);
                      if (e.key === 'ArrowLeft') step(r, c, 0, -1);
                      if (e.key === 'ArrowDown') step(r, c, 1, 0);
                      if (e.key === 'ArrowUp') step(r, c, -1, 0);
                    }}
                    maxLength={1}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    inputMode="text"
                    aria-label={`${r + 1}:${c + 1}`}
                  />
                </div>
              );
            }),
          )}
        </div>
      </div>

      <div className="cw__clues">
        {(['across', 'down'] as const).map((dir) => {
          const list = entries.filter((entry) => entry.dir === dir);
          if (!list.length) return null;
          return (
            <div key={dir} className="cw__clue-col">
              <h3 className="cw__clue-title">{dir === 'across' ? '➡' : '⬇'}</h3>
              <ol className="cw__clue-list">
                {list.map((entry) => {
                  const index = entries.indexOf(entry);
                  const done =
                    [...entry.answer].every(
                      (letter, i) =>
                        fold(
                          values[entry.row + (entry.dir === 'down' ? i : 0)]?.[
                            entry.col + (entry.dir === 'across' ? i : 0)
                          ] ?? '',
                        ) === fold(letter),
                    ) && checked;
                  return (
                    <li key={`${entry.row}-${entry.col}-${entry.dir}`}>
                      <button
                        type="button"
                        className={`cw__clue ${done ? 'is-done' : ''}`}
                        onClick={() => {
                          setActive(index);
                          focus(entry.row, entry.col);
                        }}
                      >
                        <b>{entry.number}</b> {entry.clue}{' '}
                        <span className="cw__len">({entry.answer.length})</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>

      <div className="ex__actions">
        <button type="button" className="btn" onClick={check}>
          {t('check')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={reveal}>
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(grid.map((row) => row.map(() => '')));
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked && (
        <div className={`ex__result ${score === letters ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {letters}
        </div>
      )}
    </div>
  );
}
