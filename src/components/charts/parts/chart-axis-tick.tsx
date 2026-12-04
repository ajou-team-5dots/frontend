'use client';

interface ChartAxisTickProps {
  /** y axis: right-aligned and centered on the grid line. x axis: centered below the axis. */
  axis: 'x' | 'y';
  // The props below are filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
  payload?: { value?: unknown };
  tickFormatter?: (value: unknown, index: number) => string;
}

/**
 * Axis tick label: AK/Caption in viz/axis/label, tabular numbers (Figma 327:1177, 327:1182).
 * Pass as an element, `tick={<ChartAxisTick axis="y" />}`; the axis tickFormatter still applies.
 */
export function ChartAxisTick({
  axis,
  x,
  y,
  index = 0,
  payload,
  tickFormatter,
}: ChartAxisTickProps) {
  if (x == null || y == null) return null;
  const value = payload?.value;
  return (
    <text
      x={x}
      y={y}
      textAnchor={axis === 'y' ? 'end' : 'middle'}
      dominantBaseline={axis === 'y' ? 'central' : 'text-before-edge'}
      className="fill-ak-viz-axis-label text-ak-caption tabular-nums"
    >
      {tickFormatter ? tickFormatter(value, index) : String(value)}
    </text>
  );
}
