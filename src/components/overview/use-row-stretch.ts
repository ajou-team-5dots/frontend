'use client';

import { useSyncExternalStore } from 'react';

import { OVERVIEW_ROWS, type OverviewRow } from './overview-layout';

// The script side of the overview rows (--overview-card-row-* in globals.css). On the Figma
// layout (2xl, two card rows) a screen taller than the Figma page (1227 = rows 588 + 467 and 172
// around them: header 28 + 68 + 24, 12 between the rows, 40 below) gives each row half of the
// spare height; a shorter one takes the missing height from the rows in Figma's 588 : 467 ratio,
// and once a row is at its minimum the other takes the rest. Charts add this change to their
// plot height; the other card in the row follows the grid row. The card heights come from CSS,
// so they are right before hydration.
//
// The row heights are read from CSS (registered as lengths, so getComputedStyle gives px): the
// script then uses the very height CSS uses, also when 100dvh is fractional (browser zoom) while
// window.innerHeight is a whole number. Rounded down, so a plot is never taller than its card.
// Where the registration is not supported the same formula runs here on innerHeight.

const FIGMA_PAGE_HEIGHT = 1227;
/** Both rows in Figma (588 + 467): a shorter screen takes from each row by its share. */
const FIGMA_ROWS_HEIGHT = 1055;
const WIDE = '(min-width: 96rem)';

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/** globals.css on innerHeight, for browsers without @property. */
function rowHeightByFormula(row: OverviewRow): number {
  const { height } = OVERVIEW_ROWS[row];
  if (!window.matchMedia(WIDE).matches) return height;
  const spare = window.innerHeight - FIGMA_PAGE_HEIGHT;
  const ratio = (key: OverviewRow) =>
    OVERVIEW_ROWS[key].height +
    Math.max(0, spare) / 2 +
    (Math.min(0, spare) * OVERVIEW_ROWS[key].height) / FIGMA_ROWS_HEIGHT;
  const other: OverviewRow = row === 1 ? 2 : 1;
  const rows = window.innerHeight - (FIGMA_PAGE_HEIGHT - FIGMA_ROWS_HEIGHT);
  return Math.max(OVERVIEW_ROWS[row].min, rows - Math.max(OVERVIEW_ROWS[other].min, ratio(other)));
}

function rowChange(row: OverviewRow): number {
  // Registered: "506.1px". Without @property the raw "max(…)" text, which does not parse.
  const css = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(`--overview-card-row-${row}`),
  );
  const rowHeight = Number.isFinite(css) ? css : rowHeightByFormula(row);
  return Math.floor(rowHeight - OVERVIEW_ROWS[row].height);
}

const SNAPSHOT = { 1: () => rowChange(1), 2: () => rowChange(2) } as const;

/** The server cannot know the screen. */
const unknown = () => null;

/**
 * Px to add to a chart plot in this overview row (negative: to take from it). 0 below 2xl and at
 * the Figma page height. null in the server render and while hydrating: draw the Figma plot and
 * hold the card with CHART_BOX_BEFORE_HYDRATION (overview-layout.ts), so a shorter screen does
 * not show the card at its Figma height for a moment.
 */
export function useRowStretch(row: OverviewRow): number | null {
  return useSyncExternalStore(subscribe, SNAPSHOT[row], unknown);
}
