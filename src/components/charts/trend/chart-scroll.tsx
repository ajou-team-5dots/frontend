'use client';

import type { ReactNode } from 'react';

import { CHART_GEOMETRY } from '../parts/chart-config';

/** Up to this many dates fit the card; more scroll sideways (issue #12: 8 days or more). */
export const MAX_UNSCROLLED_POINTS = 7;

/** Chart width: a number when it scrolls, '100%' (responsive) when it fits. */
export type ChartWidth = number | '100%';

interface ChartScrollProps {
  /** Number of dates (x categories). */
  count: number;
  /** Width per date when scrolling, px (the Figma spacing at 700 wide). */
  pitch: number;
  /** Accessible name of the scroll region, e.g. "던전별 전투 추이". */
  label: string;
  children: (width: ChartWidth) => ReactNode;
}

/**
 * Lets a date chart scroll sideways once it has more than 7 dates: the chart keeps the Figma
 * spacing per date and the region scrolls. Its content is as wide as the chart (w-max), so an
 * HTML x label row under the chart spans the same width. The region itself takes no tab stop (jsx-a11y
 * no-noninteractive-tabindex); the chart svg inside is focusable (recharts accessibility layer),
 * which satisfies axe scrollable-region-focusable and moves the tooltip by arrow keys.
 */
export function ChartScroll({ count, pitch, label, children }: ChartScrollProps) {
  if (count <= MAX_UNSCROLLED_POINTS) return children('100%');
  const width = CHART_GEOMETRY.yAxisWidth + CHART_GEOMETRY.margin.right + count * pitch;
  return (
    <div role="region" aria-label={label} className="overflow-x-auto">
      <div className="w-max">{children(width)}</div>
    </div>
  );
}
