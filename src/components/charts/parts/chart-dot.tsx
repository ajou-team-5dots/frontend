'use client';

import type { DotItemDotProps } from 'recharts';

import { BORDER_WIDTH, COLOR, STROKE } from '@/styles/tokens';

import { isLowSample, readNumber } from './chart-config';

interface ChartDotProps {
  cx?: number;
  cy?: number;
  /** Series color (the line stroke). */
  color?: string;
  /** Sample size behind this point. Under 30 draws a hollow dot. */
  sampleSize?: number;
  /** Radius, px. Figma markers are 8 across inside a 12 frame. */
  size?: number;
}

/**
 * Point on a line chart. Filled in the series color; hollow (surface fill, series stroke) when
 * the point's sample is under 30 (issue #11 common rule).
 */
export function ChartDot({ cx, cy, color, sampleSize, size = 4 }: ChartDotProps) {
  if (cx == null || cy == null) return null;
  const hollow = isLowSample(sampleSize);
  return (
    <circle
      cx={cx}
      cy={cy}
      r={hollow ? size - STROKE.icon / 2 : size}
      fill={hollow ? COLOR.bg.surface : color}
      stroke={hollow ? color : 'none'}
      strokeWidth={hollow ? STROKE.icon : 0}
    />
  );
}

/**
 * recharts `dot` renderer: `<Line dot={chartDot({ sampleKey: 'n' })} />`. sampleKey names the
 * datum field with the sample size; without it every dot is filled.
 */
export function chartDot({ sampleKey }: { sampleKey?: string } = {}) {
  function renderDot({ cx, cy, stroke, payload, index }: DotItemDotProps) {
    return (
      <ChartDot
        key={index}
        cx={cx}
        cy={cy}
        color={stroke}
        sampleSize={sampleKey ? readNumber(payload, sampleKey) : undefined}
      />
    );
  }
  return renderDot;
}

/**
 * recharts `activeDot` for the hovered or focused point: series fill with a bg/surface ring, so
 * it never takes recharts' default white (#fff). `<Line activeDot={chartActiveDot()} />`.
 */
export function chartActiveDot({ size = 4 }: { size?: number } = {}) {
  return { r: size, stroke: COLOR.bg.surface, strokeWidth: BORDER_WIDTH.thick } as const;
}
