'use client';

import type { ReactNode } from 'react';

import { CHART_GEOMETRY } from '../parts/chart-config';
import { useChartYLabelColumn } from '../parts/chart-container';

/** Up to this many dates fit the card; more scroll sideways (issue #12: 8 days or more). */
export const MAX_UNSCROLLED_POINTS = 7;

/** Chart width: a number when it scrolls, '100%' (responsive) when it fits. */
export type ChartWidth = number | '100%';

interface ChartScrollProps {
  /** Number of dates (x categories). */
  count: number;
  /** Width per date when scrolling, px (the Figma spacing at 700 wide). */
  pitch: number;
  /**
   * 'point' (line charts): dates sit on the plot edges, so the plot is (count − 1) × pitch.
   * 'band' (bar charts, default): each date owns a band, so the plot is count × pitch.
   */
  scale?: 'point' | 'band';
  /** Point charts: the x axis padding on each side (CHART_GEOMETRY.pointInset), added to the width. */
  inset?: number;
  /** Chart name for the scroll region, e.g. "던전별 전투 추이" → "던전별 전투 추이, 가로로 스크롤". */
  label: string;
  children: (width: ChartWidth) => ReactNode;
}

/**
 * Lets a date chart scroll sideways once it has more than 7 dates: the chart keeps the Figma
 * spacing per date and the region scrolls. Its content is as wide as the chart (w-max), so an
 * HTML x label row under the chart spans the same width. The region is focusable (axe
 * scrollable-region-focusable; eslint allows tabIndex on role="region"), so keyboard users
 * scroll it with ← →; the focus ring shows on the region.
 */
export function ChartScroll({
  count,
  pitch,
  scale = 'band',
  inset = 0,
  label,
  children,
}: ChartScrollProps) {
  // The y label column is 48, or wider when ChartYAxis widened it for long labels.
  const yLabelWidth = useChartYLabelColumn().width;
  // One flex item either way, so a parent's gap does not split the chart from its label row.
  if (count <= MAX_UNSCROLLED_POINTS) return <div>{children('100%')}</div>;
  const steps = scale === 'point' ? count - 1 : count;
  const width = yLabelWidth + CHART_GEOMETRY.margin.right + steps * pitch + inset * 2;
  return (
    <div
      role="region"
      aria-label={`${label}, 가로로 스크롤`}
      tabIndex={0}
      className="overflow-x-auto rounded-md outline-hidden focus-visible:shadow-ak-focus-ring"
    >
      <div className="w-max">{children(width)}</div>
    </div>
  );
}
