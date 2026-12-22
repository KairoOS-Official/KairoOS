import { useEffect, useRef, useState } from 'react';

const TILE_MIN_WIDTH = 170;
const GRID_GAP = 20;

/** Calcule le nombre de colonnes réellement affichées pour synchroniser le focus manette. */
export function useGridColumns<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [columns, setColumns] = useState(4);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const available = el.clientWidth + GRID_GAP;
      const next = Math.max(1, Math.floor(available / (TILE_MIN_WIDTH + GRID_GAP)));
      setColumns(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, columns };
}
