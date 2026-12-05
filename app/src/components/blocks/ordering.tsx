import { useState } from 'react';
import type { OrderingBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface OrderingDraft {
  order: number[];
  checked: boolean;
}

function seedOf(text: string): number {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    seed ^= text.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

function shuffle(length: number, seed: number): number[] {
  const order = Array.from({ length }, (_, index) => index);
  let state = seed || 1;
  for (let i = order.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
  }
  if (length > 1 && order.every((value, index) => value === index)) {
    order.push(order.shift() ?? 0);
  }
  return order;
}

function normalize(order: number[] | undefined, length: number, seed: number): number[] {
  const valid =
    Array.isArray(order) &&
    order.length === length &&
    new Set(order).size === length &&
    order.every((value) => Number.isInteger(value) && value >= 0 && value < length);
  return valid ? order : shuffle(length, seed);
}

export function OrderingView({ block }: { block: OrderingBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const items = block.params.items;
  const seed = seedOf(block.id);
  const restored = useRestoredDraft<OrderingDraft>(block.id, items.length);
  const [order, setOrder] = useState<number[]>(() =>
    normalize(restored?.order ?? block.params.start, items.length, seed),
  );
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, items.length, { order, checked });

  const score = items.reduce((sum, _, index) => sum + (order[index] === index ? 1 : 0), 0);

  const move = (position: number, delta: number) => {
    const target = position + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[position], next[target]] = [next[target] ?? 0, next[position] ?? 0];
    setOrder(next);
    setChecked(false);
  };

  return (
    <div className="ex ordering">
      {block.params.taskDescription ? (
        <div
          className="ordering__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
        />
      ) : null}

      <ol className="ordering__list">
        {order.map((itemIndex, position) => {
          const correct = checked && itemIndex === position;
          const wrong = checked && itemIndex !== position;
          return (
            <li
              key={`${itemIndex}-${position}`}
              className={`ordering__item ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`}
            >
              <span className="ordering__num">{position + 1}</span>
              <span className="ordering__text" lang="lt">
                {items[itemIndex]}
              </span>
              <span className="ordering__moves">
                <button
                  type="button"
                  className="ordering__move"
                  aria-label={t('moveUp')}
                  onClick={() => move(position, -1)}
                  disabled={position === 0 || checked}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="ordering__move"
                  aria-label={t('moveDown')}
                  onClick={() => move(position, 1)}
                  disabled={position === order.length - 1 || checked}
                >
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, score, items.length);
          }}
          disabled={checked}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setOrder(items.map((_, index) => index));
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setOrder(shuffle(items.length, seed));
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked ? (
        <div className={`ex__result ${score === items.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {items.length}
        </div>
      ) : null}
    </div>
  );
}
