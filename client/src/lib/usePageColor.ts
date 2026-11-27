import { useEffect } from 'react';

/**
 * Every round is a new album page with its own printed color.
 * Sets `data-page` on <html>; the colors live in styles/album.css.
 */
export function usePageColor(round: number | undefined) {
  useEffect(() => {
    const page = round && round > 0 ? ((round - 1) % 5) + 1 : 0;
    document.documentElement.dataset.page = String(page);
  }, [round]);
}
