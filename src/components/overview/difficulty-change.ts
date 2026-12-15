// The change shown in a 「특정 기간과 달라진 난이도」 cell, from the backend's diff. A plain module (no
// 'use client', no server code): the data layer (overview-transform.ts) and the stories use it.

import { type ChangeCell, diffCellOf } from '@/components/charts/matrix/change-heatmap-table';
import type { DifficultyCell, DifficultyMetric } from '@/types/screen-api';

/**
 * Unit and decimals of each metric's change (Figma 326:2077: %p · %p · 초 · %p). Death rate (per
 * 100 encounters, about 0.1–0.6) and HP loss (a few %) move in hundredths, so they keep the two
 * decimals their values are written with; a tenth would round most changes to 0.0. The widest
 * text is then "99.9%p" / "9.99%p", which the 88-wide compact badge holds.
 */
export const DIFFICULTY_CHANGE: Record<DifficultyMetric, { unit: string; digits: number }> = {
  death: { unit: '%p', digits: 2 },
  kill: { unit: '%p', digits: 1 },
  ttk: { unit: '초', digits: 1 },
  hp: { unit: '%p', digits: 2 },
};

/**
 * One cell: the backend's `diff` = view − cmp in the metric's unit (SCREEN_API_GUIDE, 12/15
 * contract; null when either side is missing). Not worked out again here. The smaller sample of
 * the two periods (API `low` = either under 30) gets the dashed border; without a compare period
 * there is no sample to judge, so no border (Figma 비교 기록 없음 1073:18033: plain "–").
 */
export function toChangeCell(
  cell: DifficultyCell,
  metric: DifficultyMetric,
  hasCompare = true,
): ChangeCell {
  const { unit, digits } = DIFFICULTY_CHANGE[metric];
  return diffCellOf(
    cell.diff,
    unit,
    digits,
    hasCompare ? Math.min(cell.nView, cell.nCmp) : undefined,
  );
}
