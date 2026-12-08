import type { SkeletonChartKind } from '@/components/feedback/skeleton-chart-layouts';

// Figma 전체 대시보드 (338:603) at 1920: card sizes and what stands in for each card while it
// loads (Loading / 메인 1104:6095). Plain module: the page (server) and the cards (client) share it.

export type OverviewCardKey = 'trend' | 'difficulty' | 'progress' | 'play';

export interface OverviewCardLayout {
  title: string;
  /**
   * Grid columns. Figma layout (8 + 4, 6 + 6) from 2xl (1536); row 2 side by side from xl
   * (1280); below that every card takes the full width.
   */
  span: string;
  /** Card height in Figma (row 1: 588, row 2: 467). */
  height: number;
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
    span: 'col-span-12 2xl:col-span-8',
    height: 588,
    contentHeight: 423,
    skeleton: 'multi-line',
  },
  difficulty: {
    title: '특정 기간과 달라진 난이도',
    span: 'col-span-12 2xl:col-span-4',
    height: 588,
    // Table key 20 + 16 + table 371.
    contentHeight: 407,
    skeleton: 'change-heatmap-table',
  },
  progress: {
    title: '처치 · 채집 진행 현황',
    span: 'col-span-12 xl:col-span-6',
    height: 467,
    contentHeight: 302,
    skeleton: 'grouped-stacked-column',
  },
  play: {
    title: '던전별 플레이 양상',
    span: 'col-span-12 xl:col-span-6',
    height: 467,
    contentHeight: 302,
    skeleton: 'categorical-share-bar',
  },
};

export const OVERVIEW_CARD_KEYS = ['trend', 'difficulty', 'progress', 'play'] as const;
