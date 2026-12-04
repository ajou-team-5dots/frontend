'use client';

import { cn } from '@/lib/utils';

import { CHART_GEOMETRY } from './chart-config';

interface ChartAxisTickProps {
  /** y axis: right-aligned and centered on the grid line. x axis: centered below the axis. */
  axis: 'x' | 'y';
  /** Label color class (fill-*). Default fill-ak-viz-axis-label (Figma viz/axis/label). */
  labelClassName?: string;
  // The props below are filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
  payload?: { value?: unknown };
  tickFormatter?: (value: unknown, index: number) => string;
}

/**
 * Axis tick label: AK/Caption in viz/axis/label, proportional figures (Figma 327:1177, 327:1182).
 * Pass as an element, `tick={<ChartAxisTick axis="y" />}`; the axis tickFormatter still applies.
 */
export function ChartAxisTick({
  axis,
  labelClassName = 'fill-ak-viz-axis-label',
  x,
  y,
  index = 0,
  payload,
  tickFormatter,
}: ChartAxisTickProps) {
  if (x == null || y == null) return null;
  const value = payload?.value;
  // y labels: the 18 line box is centered on the grid line. x labels: the line box top sits at
  // y, so its middle is half a line lower. Both center the text (see captionHalfLine).
  const centerY = axis === 'y' ? Number(y) : Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <text
      x={x}
      y={centerY}
      textAnchor={axis === 'y' ? 'end' : 'middle'}
      dominantBaseline="central"
      className={cn('text-ak-caption', labelClassName)}
    >
      {tickFormatter ? tickFormatter(value, index) : String(value)}
    </text>
  );
}
