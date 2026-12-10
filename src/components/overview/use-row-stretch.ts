'use client';

import { useSyncExternalStore } from 'react';

import { OVERVIEW_ROWS, type OverviewRow } from './overview-layout';

// The script side of the overview rows (--overview-card-row-* in globals.css). On the Figma
// layout (2xl, two card rows) a screen taller than the Figma page (1227 at 1920 wide: header
// 28 + 68 + 24, rows 588 and 467 with 12 between, 40 below) gives each row half of the spare
// height; a shorter one takes the missing height from the rows in Figma's 588 : 467 ratio, down
// to each row's minimum. Charts add this change to their plot height; the other card in the row
// follows the grid row. The card heights take the same amount from CSS, so they are right before
// hydration. Rounded down here, so a plot is never taller than its card.

const FIGMA_PAGE_HEIGHT = 1227;
/** Both rows in Figma (588 + 467): a shorter screen takes from each row by its share. */
const FIGMA_ROWS_HEIGHT = 1055;
const WIDE = '(min-width: 96rem)';

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function rowChange(row: OverviewRow): number {
  if (!window.matchMedia(WIDE).matches) return 0;
  const { height, min } = OVERVIEW_ROWS[row];
  const spare = window.innerHeight - FIGMA_PAGE_HEIGHT;
  const change = spare >= 0 ? spare / 2 : (spare * height) / FIGMA_ROWS_HEIGHT;
  return Math.floor(Math.max(min - height, change));
}

const SNAPSHOT = { 1: () => rowChange(1), 2: () => rowChange(2) } as const;

/** The server cannot know the screen. */
const unknown = () => null;

/**
 * Px to add to a chart plot in this overview row (negative: to take from it). 0 below 2xl and at
 * the Figma page height. null in the server render and while hydrating: draw the Figma plot and
 * hold the card with overviewChartBox, so a shorter screen does not show the card at its Figma
 * height for a moment.
 */
export function useRowStretch(row: OverviewRow): number | null {
  return useSyncExternalStore(subscribe, SNAPSHOT[row], unknown);
}
