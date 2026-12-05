import { useMemo, useState } from 'react';
import type { FillTableBlock } from '../../data/types';
import { useT } from '../../i18n';
import { isGapCorrect } from '../../lib/blanks';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface FillTableDraft {
  values: string[];
  checked: boolean;
}

type LayoutCell =
  { kind: 'text'; text: string } | { kind: 'blank'; index: number; answers: string[] };

export function FillTableView({ block }: { block: FillTableBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const { columns, rows } = block.params;

  const layout = useMemo(() => {
    const blanksBefore = rows.map((_, rowIndex) =>
      rows
        .slice(0, rowIndex)
        .reduce(
          (sum, previous) => sum + previous.filter((cell) => typeof cell !== 'string').length,
          0,
        ),
    );
    const matrix = rows.map((row, rowIndex) =>
      row.map<LayoutCell>((cell, cellIndex) => {
        if (typeof cell === 'string') return { kind: 'text', text: cell };
        const index =
          (blanksBefore[rowIndex] ?? 0) +
          row.slice(0, cellIndex).filter((previous) => typeof previous !== 'string').length;
        return { kind: 'blank', index, answers: cell.answers };
      }),
    );
    const total = rows.reduce(
      (sum, row) => sum + row.filter((cell) => typeof cell !== 'string').length,
      0,
    );
    return { matrix, total };
  }, [rows]);

  const restored = useRestoredDraft<FillTableDraft>(block.id, layout.total);
  const [values, setValues] = useState<string[]>(
    () => restored?.values ?? Array.from({ length: layout.total }, () => ''),
  );
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, layout.total, { values, checked });

  const correctness = layout.matrix.map((row) =>
    row.map((cell) =>
      cell.kind === 'blank'
        ? isGapCorrect({ answers: cell.answers }, values[cell.index] ?? '')
        : true,
    ),
  );
  const score = layout.matrix.reduce(
    (sum, row, rowIndex) =>
      sum +
      row.reduce(
        (rowSum, cell, cellIndex) =>
          cell.kind === 'blank' && correctness[rowIndex]?.[cellIndex] ? rowSum + 1 : rowSum,
        0,
      ),
    0,
  );

  return (
    <div className="ex fill-table">
      <div className="fill-table__scroll">
        <table className="fill-table__table">
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={`${column}-${index}`}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {layout.matrix.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) =>
                  cell.kind === 'text' ? (
                    <td key={cellIndex}>{cell.text}</td>
                  ) : (
                    <td key={cellIndex} className="fill-table__cell">
                      <input
                        className={`fill-table__input ${
                          checked
                            ? correctness[rowIndex]?.[cellIndex]
                              ? 'is-correct'
                              : 'is-wrong'
                            : ''
                        }`}
                        value={values[cell.index] ?? ''}
                        onChange={(event) => {
                          const next = [...values];
                          next[cell.index] = event.target.value;
                          setValues(next);
                        }}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        aria-label={`${t('chapter')} ${cell.index + 1}`}
                      />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, score, layout.total);
          }}
          disabled={checked}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            const next = [...values];
            for (const row of layout.matrix) {
              for (const cell of row) {
                if (cell.kind === 'blank') next[cell.index] = cell.answers[0] ?? '';
              }
            }
            setValues(next);
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setValues(Array.from({ length: layout.total }, () => ''));
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked ? (
        <div className={`ex__result ${score === layout.total ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {layout.total}
        </div>
      ) : null}
    </div>
  );
}
