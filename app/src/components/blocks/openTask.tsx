import { useState } from 'react';
import type { OpenTaskBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';

interface OpenTaskDraft {
  values: string[];
}

export function OpenTaskView({ block }: { block: OpenTaskBlock }) {
  const t = useT();
  const items = block.params.items ?? [];
  const samples = Array.isArray(block.params.sample)
    ? block.params.sample
    : block.params.sample
      ? [block.params.sample]
      : [];
  const total = Math.max(items.length, 1);
  const restored = useRestoredDraft<OpenTaskDraft>(block.id, total);
  const [values, setValues] = useState<string[]>(
    () => restored?.values ?? Array.from({ length: total }, () => ''),
  );
  const [showSample, setShowSample] = useState(false);
  useDraftSaver(block.id, total, { values });

  const fields = items.length ? items : [''];

  return (
    <div className="ex open-task">
      {block.params.task ? (
        <div
          className="open-task__task prose"
          dangerouslySetInnerHTML={{ __html: block.params.task }}
        />
      ) : null}

      {fields.map((item, index) => (
        <div className="open-task__item" key={index}>
          {item ? (
            <div className="open-task__prompt prose" dangerouslySetInnerHTML={{ __html: item }} />
          ) : null}
          <textarea
            className="open-task__input"
            rows={items.length > 1 ? 2 : 4}
            placeholder={block.params.placeholder}
            value={values[index] ?? ''}
            onChange={(event) => {
              const next = [...values];
              next[index] = event.target.value;
              setValues(next);
            }}
            spellCheck={false}
          />
          {showSample && samples[index] ? (
            <div
              className="open-task__sample prose"
              dangerouslySetInnerHTML={{ __html: samples[index] ?? '' }}
            />
          ) : null}
        </div>
      ))}

      {samples.length ? (
        <div className="ex__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setShowSample((current) => !current)}
          >
            {showSample ? t('hideSample') : t('showSample')}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setValues(Array.from({ length: total }, () => ''))}
          >
            {t('reset')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
