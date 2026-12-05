import { useState } from 'react';
import type { WordChainBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';

interface WordChainDraft {
  text: string;
  checked: boolean;
}

export function WordChainView({ block }: { block: WordChainBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const words = block.params.words;
  const restored = useRestoredDraft<WordChainDraft>(block.id, words.length);
  const [text, setText] = useState(restored?.text ?? '');
  const [checked, setChecked] = useState(restored?.checked ?? false);
  useDraftSaver(block.id, words.length, { text, checked });

  const typed = new Set(
    text
      .toLocaleLowerCase('lt')
      .split(/[^\p{L}]+/u)
      .filter(Boolean),
  );
  const found = words.filter((word) => typed.has(word.toLocaleLowerCase('lt')));
  const score = found.length;

  return (
    <div className="ex word-chain">
      {block.params.taskDescription ? (
        <div
          className="word-chain__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.taskDescription }}
        />
      ) : null}

      <div className="word-chain__strip" lang="lt">
        {block.params.chain}
      </div>

      <textarea
        className="word-chain__input"
        rows={3}
        value={text}
        placeholder="pvz. lietuvis, mes, jie…"
        onChange={(event) => {
          setText(event.target.value);
          setChecked(false);
        }}
        spellCheck={false}
      />

      <div className="word-chain__found">
        {words.map((word) => (
          <span key={word} className={`word-chain__word ${found.includes(word) ? 'is-found' : ''}`}>
            {word}
          </span>
        ))}
      </div>

      <div className="ex__actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setChecked(true);
            setResult(block.id, score, words.length);
          }}
        >
          {t('check')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setText(words.join(', '));
            setChecked(true);
          }}
        >
          {t('showSolution')}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setText('');
            setChecked(false);
            clearResult(block.id);
          }}
        >
          {t('reset')}
        </button>
      </div>

      {checked ? (
        <div className={`ex__result ${score === words.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {words.length}
        </div>
      ) : null}
    </div>
  );
}
