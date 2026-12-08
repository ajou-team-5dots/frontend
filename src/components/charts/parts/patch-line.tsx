'use client';

import { ReferenceLine, type ReferenceLineProps } from 'recharts';

import { BORDER_WIDTH, DATAVIZ } from '@/styles/tokens';

import { CHART_GEOMETRY, DASH_PATTERN } from './chart-config';
import type { ChartLineViewBox } from './reference-line';

interface PatchLabelProps {
  text: string;
  // Filled in by recharts when it clones the label element.
  viewBox?: ChartLineViewBox;
}

function PatchLabel({ text, viewBox }: PatchLabelProps) {
  if (viewBox?.x == null || viewBox.y == null) return null;
  return (
    <text
      x={viewBox.x}
      y={viewBox.y - CHART_GEOMETRY.patchLabelGap - CHART_GEOMETRY.captionHalfLine}
      dominantBaseline="central"
      className="fill-ak-text-secondary text-ak-caption"
    >
      {text}
    </text>
  );
}

interface ChartPatchLineProps extends Omit<
  ReferenceLineProps,
  'y' | 'label' | 'stroke' | 'strokeWidth' | 'strokeDasharray' | 'ref'
> {
  /** Category (date) or value on the x axis where the patch landed, e.g. "10/14". */
  x: number | string;
  /** Figma Label, e.g. "패치 10/14". Drawn above the plot: set margin.top to
   * CHART_GEOMETRY.patchMarginTop. */
  label?: string;
}

/**
 * Figma Chart Part / Patch Line (327:1152): vertical patch/event annotation, dashed 4/3 at 1px in
 * viz/annotation/patch, label AK/Caption text/secondary 4 above the line, starting at the line.
 * In small multiples draw it at the same x in every panel.
 */
export function ChartPatchLine({ x, label, ...props }: ChartPatchLineProps) {
  return (
    <ReferenceLine
      x={x}
      stroke={DATAVIZ.annotation.patch}
      strokeWidth={BORDER_WIDTH.thin}
      strokeDasharray={DASH_PATTERN}
      label={label ? <PatchLabel text={label} /> : undefined}
      {...props}
    />
  );
}
