import { useEffect, useState } from 'react';
import type { DragElement, DragImageBlock } from '../../data/types';
import { useT } from '../../i18n';
import { useDraftSaver, useRestoredDraft } from '../../lib/draft';
import { useProgress } from '../../store/progress';
import { useDragSource } from '../dnd/useDragSource';

function ElementContent({ element }: { element: DragElement }) {
  const { library, params } = element.type;
  if (library.startsWith('H5P.Image') && params.file) {
    return <img src={params.file.path} alt={params.alt ?? ''} draggable={false} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: params.text ?? '' }} />;
}

interface DragImageDraft {
  placed: Record<string, string>;
  checked: boolean;
}

export function DragImageView({ block }: { block: DragImageBlock }) {
  const t = useT();
  const setResult = useProgress((s) => s.setResult);
  const clearResult = useProgress((s) => s.clearResult);
  const { settings, task } = block.params.question;
  const elements = task.elements;
  const zones = task.dropZones;
  const restored = useRestoredDraft<DragImageDraft>(block.id, elements.length);

  /** zoneId -> elementId */
  const [placed, setPlaced] = useState<Record<string, string>>(restored?.placed ?? {});
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(restored?.checked ?? false);
  const [crop, setCrop] = useState(100);
  useDraftSaver(block.id, elements.length, { placed, checked });

  const onPointerDown = useDragSource({
    onDrop: (elementId, zoneId) => {
      place(elementId, zoneId);
      setSelected(null);
    },
    onTap: (elementId) => {
      if (selected === elementId) {
        setSelected(null);
        return;
      }
      if (selected) {
        place(selected, null);
        setSelected(null);
        return;
      }
      setSelected(elementId);
    },
  });

  function place(elementId: string, zoneId: string | null) {
    setChecked(false);
    setPlaced((prev) => {
      const next: Record<string, string> = {};
      for (const [z, el] of Object.entries(prev)) {
        if (el !== elementId && z !== zoneId) next[z] = el;
      }
      if (zoneId) next[zoneId] = elementId;
      return next;
    });
  }

  function zoneState(zoneId: string, elementId: string | undefined): string {
    if (!checked || !elementId) return '';
    const zone = zones[Number(zoneId)];
    const correct = zone?.correctElements?.includes(elementId) ?? false;
    return correct ? 'is-correct' : 'is-wrong';
  }

  const score = Object.entries(placed).filter(([zoneId, elementId]) =>
    zones[Number(zoneId)]?.correctElements?.includes(elementId),
  ).length;

  function check() {
    setChecked(true);
    setResult(block.id, score, elements.length);
  }

  const background = settings.background?.path;

  // Certaines images de fond n'occupent que la moitié gauche du canevas (le
  // reste était réservé aux éléments à glisser). On recadre pour ne pas
  // laisser un grand vide sur mobile, sans jamais couper une zone de dépôt.
  const zonesMaxX = Math.max(0, ...zones.map((z) => z.x + z.width));

  useEffect(() => {
    if (!background) return;
    let cancelled = false;
    const img = new Image();
    img.src = background;
    img.onload = () => {
      if (cancelled) return;
      const width = 240;
      const height = Math.max(1, Math.round((width * img.naturalHeight) / img.naturalWidth));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, width, height);
      const { data } = ctx.getImageData(0, 0, width, height);
      let right = 0;
      for (let x = width - 1; x >= 0; x--) {
        for (let y = 0; y < height; y++) {
          if ((data[(y * width + x) * 4 + 3] ?? 0) > 12) {
            right = x;
            break;
          }
        }
        if (right) break;
      }
      const opaqueRight = (right / width) * 100;
      const target = Math.min(100, Math.max(zonesMaxX + 3, opaqueRight + 3));
      setCrop(target >= 92 ? 100 : target);
    };
    return () => {
      cancelled = true;
    };
  }, [background, zonesMaxX]);

  return (
    <div className="ex dnd">
      <div
        className="dnd__canvas"
        style={{
          width: `${crop}%`,
          aspectRatio: `${(settings.size.width * crop) / 100} / ${settings.size.height}`,
          backgroundImage: background ? `url(${background})` : undefined,
          backgroundSize: `${(100 / crop) * 100}% 100%`,
          backgroundPosition: 'left top',
          backgroundColor: settings.canvasColor,
        }}
      >
        {(settings.labels ?? []).map((label, i) => (
          <span
            key={`label-${i}`}
            className={`dnd__label ${label.bold ? 'is-bold' : ''}`}
            style={{ left: `${label.x}%`, top: `${label.y}%`, color: settings.labelColor }}
          >
            {label.text}
          </span>
        ))}

        {zones.map((zone, i) => {
          const zoneId = String(i);
          const elementId = placed[zoneId];
          const element = elementId !== undefined ? elements[Number(elementId)] : undefined;
          return (
            <div
              key={zoneId}
              data-drop={zoneId}
              className={[
                'dnd__zone',
                element ? 'is-filled' : '',
                !element && !zone.backgroundOpacity ? 'is-blank' : '',
                selected && !element ? 'is-hint' : '',
                zoneState(zoneId, elementId),
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: `${(zone.x * 100) / crop}%`,
                top: `${zone.y}%`,
                width: `${(zone.width * 100) / crop}%`,
                height: `${zone.height}%`,
              }}
              onClick={() => {
                if (selected) {
                  place(selected, zoneId);
                  setSelected(null);
                } else if (elementId) {
                  place(elementId, null);
                }
              }}
            >
              {element && (
                <span className="dnd__zone-inner">
                  <ElementContent element={element} />
                </span>
              )}
            </div>
          );
        })}

        {zones.map((zone, i) => {
          const zid = String(i);
          const filledId = placed[zid];
          return (
            <button
              key={`pin-${i}`}
              type="button"
              className={[
                'dnd__pin',
                selected !== null && filledId === undefined ? 'is-active' : '',
                filledId !== undefined ? 'is-filled' : '',
                zoneState(zid, filledId),
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left:
                  filledId !== undefined
                    ? `${(zone.x * 100) / crop}%`
                    : `${((zone.x + zone.width / 2) * 100) / crop}%`,
                top: filledId !== undefined ? `${zone.y}%` : `${zone.y + zone.height / 2}%`,
              }}
              onClick={() => {
                if (selected !== null && filledId === undefined) {
                  place(selected, zid);
                  setSelected(null);
                } else if (filledId !== undefined && selected === null) {
                  place(filledId, null);
                }
              }}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <p className="dnd__hint">{t('tapToPlace')}</p>

      <div className="dnd__bank dnd__bank--wrap">
        {elements.map((element, i) => {
          const id = String(i);
          const zoneEntry = Object.entries(placed).find(([, el]) => el === id);
          const isPlaced = zoneEntry !== undefined;
          const zoneIndex = zoneEntry ? Number(zoneEntry[0]) : -1;
          const isCorrect =
            checked && zoneIndex >= 0
              ? (zones[zoneIndex]?.correctElements?.includes(id) ?? false)
              : null;
          return (
            <button
              key={id}
              type="button"
              className={[
                'dnd__item',
                selected === id ? 'is-selected' : '',
                isPlaced ? 'is-placed' : '',
                isCorrect === true ? 'is-correct' : '',
                isCorrect === false ? 'is-wrong' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onPointerDown={(e) => onPointerDown(e, id)}
              onClick={() => {
                if (isPlaced && selected !== id) place(id, null);
              }}
            >
              <ElementContent element={element} />
              {isPlaced && <span className="dnd__to">→ {zoneIndex + 1}</span>}
            </button>
          );
        })}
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
        <div className={`ex__result ${score === elements.length ? 'is-ok' : 'is-bad'}`}>
          {score} {t('of')} {elements.length}
        </div>
      )}
    </div>
  );
}
