'use client';

import { ReferenceLine, type ReferenceLineProps } from 'recharts';

import { DATAVIZ, STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, DASH_PATTERN } from './chart-config';

/** Segment box recharts passes to a reference line label. */
export interface ChartLineViewBox {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

interface ReferenceLabelProps {
  text: string;
  // Filled in by recharts when it clones the label element.
  viewBox?: ChartLineViewBox;
}

function ReferenceLabel({ text, viewBox }: ReferenceLabelProps) {
  if (viewBox?.x == null || viewBox.y == null) return null;
  return (
    <text
      x={viewBox.x + (viewBox.width ?? 0) + CHART_GEOMETRY.referenceLabelGap}
      y={viewBox.y}
      dominantBaseline="central"
      className="fill-ak-viz-emphasis-reference text-ak-caption tabular-nums"
    >
      {text}
    </text>
  );
}

interface ChartReferenceLineProps extends Omit<
  ReferenceLineProps,
  'x' | 'label' | 'stroke' | 'strokeWidth' | 'strokeDasharray' | 'ref'
> {
  /** Value on the value axis (average, overall value, comparison median). */
  y: number;
  /** Figma Label, e.g. "전체 94.3%". Drawn 6 right of the line, so leave room in margin.right. */
  label?: string;
}

/**
 * Figma Chart Part / Reference Line (327:1145): horizontal reference across the plot, dashed
 * 4/3 at stroke/chart-reference (1.5) in viz/emphasis/reference, label AK/Caption to its right.
 * The value axis grows to include it (ifOverflow extendDomain).
 */
export function ChartReferenceLine({ y, label, ...props }: ChartReferenceLineProps) {
  return (
    <ReferenceLine
      y={y}
      stroke={DATAVIZ.emphasis.reference}
      strokeWidth={STROKE.chartReference}
      strokeDasharray={DASH_PATTERN}
      ifOverflow="extendDomain"
      label={label ? <ReferenceLabel text={label} /> : undefined}
      {...props}
    />
  );
}
