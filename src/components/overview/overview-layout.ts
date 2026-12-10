import type { SkeletonChartKind } from '@/components/feedback/skeleton-chart-layouts';

// Figma 전체 대시보드 (338:603) at 1920: card sizes and what stands in for each card while it
// loads (Loading / 메인 1104:6095). Plain module: the page (server) and the cards (client) share it.

/**
 * Figma height and minimum of each card row on the Figma layout (2xl). The same numbers as
 * --overview-card-row-* in globals.css. Minimums: row 1 the difficulty card with its compact
 * table, row 2 the play card with its compact table.
 */
export const OVERVIEW_ROWS = {
  1: { height: 588, min: 493 },
  2: { height: 467, min: 399 },
} as const;

export type OverviewRow = keyof typeof OVERVIEW_ROWS;

export type OverviewCardKey = 'trend' | 'difficulty' | 'progress' | 'play';

export interface OverviewCardLayout {
  title: string;
  /**
   * Grid columns. Row 1 is 7 + 5 from 2xl (1536) and Figma's 8 + 4 from 1920 (spans in
   * globals.css), so the change table's badges fit; row 2 is 6 + 6 from xl (1280). Below that
   * every card takes the full width.
   */
  span: string;
  /** Card row on the Figma layout (2xl): its height follows the screen (globals.css). */
  row: OverviewRow;
  /** Card height in Figma (row 1: 588, row 2: 467). */
  height: number;
  /**
   * The card's min-height: the row height for the screen (CSS variables in globals.css: the
   * Figma height, plus or minus the row's share of a taller or shorter screen, never under the
   * row's minimum), the same for the skeleton, the error panel and the card.
   */
  minHeight: string;
  /**
   * Height of the card's content slot in Figma (between header and footnote). An empty or error
   * panel keeps it, so the card does not jump.
   */
  contentHeight: number;
  /** Figma Skeleton / Chart variant of the card. */
  skeleton: SkeletonChartKind;
}

export const OVERVIEW_CARDS: Record<OverviewCardKey, OverviewCardLayout> = {
  trend: {
    title: '던전별 전투 추이',
    span: 'col-span-12 2xl:col-span-(--overview-span-trend)',
    row: 1,
    height: 588,
    minHeight: 'min-h-(--overview-card-row-1)',
    contentHeight: 423,
    skeleton: 'multi-line',
  },
  difficulty: {
    title: '특정 기간과 달라진 난이도',
    span: 'col-span-12 2xl:col-span-(--overview-span-difficulty)',
    row: 1,
    height: 588,
    minHeight: 'min-h-(--overview-card-row-1)',
    // Table key 20 + 16 + table 371.
    contentHeight: 407,
    skeleton: 'change-heatmap-table',
  },
  progress: {
    title: '처치 · 채집 진행 현황',
    span: 'col-span-12 xl:col-span-6',
    row: 2,
    height: 467,
    minHeight: 'min-h-(--overview-card-row-2)',
    contentHeight: 302,
    skeleton: 'grouped-stacked-column',
  },
  play: {
    title: '던전별 플레이 양상',
    span: 'col-span-12 xl:col-span-6',
    row: 2,
    height: 467,
    minHeight: 'min-h-(--overview-card-row-2)',
    contentHeight: 302,
    skeleton: 'categorical-share-bar',
  },
};

export const OVERVIEW_CARD_KEYS = ['trend', 'difficulty', 'progress', 'play'] as const;

/** The card's height at its row's minimum (the shortest it gets on the Figma layout). */
export const minCardHeight = (card: OverviewCardKey) => OVERVIEW_ROWS[OVERVIEW_CARDS[card].row].min;

/**
 * Content slot height at the row's minimum. Empty and error panels hold this much and fill the
 * rest of the slot, so they fit the shortest row and still fill a taller card.
 */
export const minContentHeight = (card: OverviewCardKey) => {
  const { height, contentHeight } = OVERVIEW_CARDS[card];
  return contentHeight - (height - minCardHeight(card));
};

/**
 * Box around a chart whose plot follows the row (useRowStretch) until the client knows the
 * screen: the server draws the Figma plot (an empty box until recharts measures it), so where
 * the rows are shorter than Figma's the box is cut to the row's content slot and the card already
 * has its final height. Elsewhere nothing changes.
 */
export const CHART_BOX_BEFORE_HYDRATION: Record<OverviewRow, string> = {
  1: 'overview-short:max-h-(--overview-content-row-1) overview-short:overflow-hidden',
  2: 'overview-short:max-h-(--overview-content-row-2) overview-short:overflow-hidden',
};

/** Grid placement and min-height of a card (its section's className). */
export const cardPlace = (card: OverviewCardKey) =>
  `${OVERVIEW_CARDS[card].span} ${OVERVIEW_CARDS[card].minHeight}`;
