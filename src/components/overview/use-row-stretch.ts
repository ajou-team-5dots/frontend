'use client';

import { useSyncExternalStore } from 'react';

// On a screen taller than the Figma page (1227 at 1920 wide: header 28 + 68 + 24, rows 588 and
// 467 with 12 between, 40 below), the Figma layout (2xl, two card rows) gives each row half of
// the spare height, so the cards reach the bottom edge. Charts add it to their plot height;
// the other card in the row stretches with the grid row. The card heights take the same amount
// from CSS (--overview-row-stretch in globals.css), so they are right before hydration and the
// plots grow inside cards that already have their final height. Rounded down here, so a plot is
// never taller than its card.

const FIGMA_PAGE_HEIGHT = 1227;
const WIDE = '(min-width: 96rem)';

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

const spare = () =>
  window.matchMedia(WIDE).matches
    ? Math.max(0, Math.floor((window.innerHeight - FIGMA_PAGE_HEIGHT) / 2))
    : 0;

/** Extra px for one card row (0 on the server, on narrower or shorter screens). */
export function useRowStretch(): number {
  return useSyncExternalStore(subscribe, spare, () => 0);
}
