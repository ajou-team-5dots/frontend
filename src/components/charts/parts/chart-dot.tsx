'use client';

import type { DotItemDotProps } from 'recharts';

import { BORDER_WIDTH, COLOR, OPACITY, STROKE } from '@/styles/tokens';

import { isLowSample, readNumber } from './chart-config';
import type { ChartPeriod } from './period-bar';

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

// ---------- two periods (03.8 기간 비교: 날짜별 선 · 단계별 점 선 · 막대 + 선 복합) ----------

/** Figma Marker on a line: the point 4 (8 across), its hole 2.5 (a 1.5 ring). */
const POINT_RADIUS = 4;
const HOLE_RADIUS = 2.5;
/** A B point on A's point (same value): a wider ring around it (Figma hole r 5, ring 1.5). */
const ON_VIEW_RING_RADIUS = 6.25;

/**
 * Figma Marker Fill of a period's point: A solid, B hollow; either Faded on a day (or stage) under
 * 30 (the analysis rule for both periods).
 */
export type PeriodPointFill = 'solid' | 'hollow' | 'faded';

/** A solid, B hollow, Faded when the sample behind the point is low. */
export const periodPointFill = (period: ChartPeriod, lowSample: boolean): PeriodPointFill => {
  if (lowSample) return 'faded';
  return period === 'A' ? 'solid' : 'hollow';
};

interface PeriodPointProps {
  cx?: number;
  cy?: number;
  period: ChartPeriod;
  /** The period's color (A: viz/period/current or the chart's own, B: compare-ink). */
  color: string;
  fill: PeriodPointFill;
  /**
   * B only: the point sits on A's point (same value). A 1.5 ring of radius 6.25 filled bg/surface
   * around it, so a white gap rings A's point drawn over it.
   */
  onView?: boolean;
}

/**
 * A point of one period (Figma Marker): solid = the color at r 4; hollow = a 1.5 ring (bg/surface
 * inside); faded = the color with a bg/surface hole at 60% (Marker Fill=Faded). data-period ·
 * data-fill (data-sample="low" when faded) name it for tests and the charts' own rules.
 */
export function PeriodPoint({ cx, cy, period, color, fill, onView = false }: PeriodPointProps) {
  if (cx == null || cy == null) return null;
  if (onView) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={ON_VIEW_RING_RADIUS}
        fill={COLOR.bg.surface}
        stroke={color}
        strokeWidth={STROKE.icon}
        data-part="dot"
        data-period={period}
        data-on-view
      />
    );
  }
  if (fill === 'hollow') {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={POINT_RADIUS - STROKE.icon / 2}
        fill={COLOR.bg.surface}
        stroke={color}
        strokeWidth={STROKE.icon}
        data-part="dot"
        data-fill="hollow"
        data-period={period}
      />
    );
  }
  return (
    <g
      data-part="dot"
      data-fill={fill}
      data-period={period}
      data-sample={fill === 'faded' ? 'low' : undefined}
    >
      <circle cx={cx} cy={cy} r={POINT_RADIUS} fill={color} />
      {fill === 'faded' ? (
        <circle
          cx={cx}
          cy={cy}
          r={HOLE_RADIUS}
          fill={COLOR.bg.surface}
          fillOpacity={1 - OPACITY.lowSample}
        />
      ) : null}
    </g>
  );
}

/**
 * recharts `dot` for one period's points: the value at `valueKey` (no point when null) and the
 * sample size at `sampleKey` (Faded under 30).
 */
export function periodDot(
  period: ChartPeriod,
  color: string,
  { valueKey, sampleKey }: { valueKey?: string; sampleKey?: string } = {},
) {
  function renderDot({ cx, cy, payload, index, value }: DotItemDotProps) {
    const shown = valueKey ? readNumber(payload, valueKey) : value;
    if (shown == null) return <g key={index} />;
    const low = sampleKey ? isLowSample(readNumber(payload, sampleKey)) : false;
    return (
      <PeriodPoint
        key={index}
        cx={cx}
        cy={cy}
        period={period}
        color={color}
        fill={periodPointFill(period, low)}
      />
    );
  }
  return renderDot;
}
