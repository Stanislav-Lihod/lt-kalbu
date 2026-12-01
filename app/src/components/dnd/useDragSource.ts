import { useCallback, useEffect, useRef } from 'react';

interface Options {
  /** Appelé au relâchement : `targetId` = valeur de `data-drop` sous le doigt, ou null. */
  onDrop: (payload: string, targetId: string | null) => void;
  /** Appelé si l'appui n'a pas bougé (tap-to-place). */
  onTap: (payload: string) => void;
}

interface Session {
  payload: string;
  startX: number;
  startY: number;
  dragging: boolean;
  ghost: HTMLElement | null;
  hover: HTMLElement | null;
}

/**
 * Glisser-déposer au doigt ou à la souris, sans HTML5 DnD (inutilisable au
 * tactile). Un simple appui déclenche aussi `onTap`, ce qui permet de placer
 * en deux taps — plus fiable que le glisser sur petit écran.
 */
export function useDragSource({ onDrop, onTap }: Options) {
  const session = useRef<Session | null>(null);
  const opts = useRef({ onDrop, onTap });

  useEffect(() => {
    opts.current = { onDrop, onTap };
  }, [onDrop, onTap]);

  const clearHover = useCallback(() => {
    const s = session.current;
    if (s?.hover) {
      s.hover.classList.remove('is-hover');
      s.hover = null;
    }
  }, []);

  useEffect(() => {
    function onMove(e: PointerEvent) {
      const s = session.current;
      if (!s) return;
      const dx = e.clientX - s.startX;
      const dy = e.clientY - s.startY;

      if (!s.dragging && Math.hypot(dx, dy) > 8) {
        s.dragging = true;
        const source = (e.target as HTMLElement | null)?.closest('.dnd__item');
        const ghost = (source as HTMLElement | null)?.cloneNode(true) as HTMLElement | null;
        if (ghost) {
          ghost.classList.add('is-ghost');
          ghost.classList.remove('is-selected');
          document.body.appendChild(ghost);
          s.ghost = ghost;
        }
      }
      if (!s.dragging) return;

      if (s.ghost) {
        s.ghost.style.left = `${e.clientX}px`;
        s.ghost.style.top = `${e.clientY}px`;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const target = el?.closest<HTMLElement>('[data-drop]') ?? null;
      if (target !== s.hover) {
        clearHover();
        if (target) {
          target.classList.add('is-hover');
          s.hover = target;
        }
      }
    }

    function onUp(e: PointerEvent) {
      const s = session.current;
      if (!s) return;
      session.current = null;
      s.ghost?.remove();
      const hoveredId = s.hover?.getAttribute('data-drop') ?? null;
      clearHover();
      if (!s.dragging) {
        opts.current.onTap(s.payload);
        return;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const targetId =
        el?.closest<HTMLElement>('[data-drop]')?.getAttribute('data-drop') ?? hoveredId;
      opts.current.onDrop(s.payload, targetId);
    }

    function onCancel() {
      const s = session.current;
      if (!s) return;
      session.current = null;
      s.ghost?.remove();
      clearHover();
    }

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [clearHover]);

  return useCallback((event: React.PointerEvent<HTMLElement>, payload: string) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    session.current = {
      payload,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
      ghost: null,
      hover: null,
    };
  }, []);
}
