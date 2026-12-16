'use client';

import { BORDER_WIDTH, DATAVIZ } from '@/styles/tokens';

import { isLowSample, readNumber } from './chart-config';
import { ChartHatch } from './hatch';

/** Which period a mark belongs to: A = the view (조회 기간), B = the compare period (비교 기간). */
export type ChartPeriod = 'A' | 'B';

/**
 * A B bar this thin or thinner has no room for its 1px border on both sides, so Figma fills it
 * with compare-ink instead (1451:11623 "처치 B 20–30초", 1.03 high).
 */
const THIN_B_BAR = BORDER_WIDTH.thin * 2;

interface PeriodBarRectProps {
  period: ChartPeriod;
  x?: number;
  y?: number;
  width: number;
  height: number;
  /** A color for the A bar other than viz/period/current (e.g. viz/attack/usage). */
  color?: string;
  /** Under 30 encounters: the Hatch (Subtle) over the bar; B fills with viz/seq-gray-3. */
  lowSample?: boolean;
}

/**
 * Figma 03.8 기간 비교 bar (1451:11475, 1451:11856): A = viz/period/current; B =
 * viz/period/compare-fill with a 1px viz/period/compare-ink border inside the bar box. Square
 * corners, as Figma. A low-sample bar gets the Hatch (Subtle) like Chart Part / Hatch; a low-sample
 * B bar fills with viz/seq-gray-3 under it (Figma "B 돌"). Works along either axis.
 */
export function PeriodBarRect({
  period,
  x = 0,
  y = 0,
  width,
  height,
  color,
  lowSample = false,
}: PeriodBarRectProps) {
  if (width <= 0 || height <= 0) return null;
  const hatch = lowSample ? <ChartHatch x={x} y={y} width={width} height={height} /> : null;
  if (period === 'A') {
    return (
      <g data-period="A" data-sample={lowSample ? 'low' : undefined}>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={color ?? DATAVIZ.period.current}
          data-part="bar"
        />
        {hatch}
      </g>
    );
  }
  if (Math.min(width, height) <= THIN_B_BAR) {
    return (
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={DATAVIZ.period.compareInk}
        data-period="B"
        data-part="bar"
      />
    );
  }
  const inset = BORDER_WIDTH.thin / 2;
  return (
    <g data-period="B" data-sample={lowSample ? 'low' : undefined}>
      <rect
        x={x + inset}
        y={y + inset}
        width={width - BORDER_WIDTH.thin}
        height={height - BORDER_WIDTH.thin}
        fill={lowSample ? DATAVIZ.seqGray[2] : DATAVIZ.period.compareFill}
        stroke={DATAVIZ.period.compareInk}
        strokeWidth={BORDER_WIDTH.thin}
        data-part="bar"
      />
      {hatch}
    </g>
  );
}

interface PeriodBarShapeProps {
  period: ChartPeriod;
  color?: string;
  /** Datum field with the sample size behind the bar; under 30 hatches it. */
  sampleKey?: string;
  // Filled in by recharts when it clones the shape element.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: unknown;
}

function PeriodBarShape({
  period,
  color,
  sampleKey,
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
}: PeriodBarShapeProps) {
  return (
    <PeriodBarRect
      period={period}
      x={x}
      y={y}
      width={width}
      height={height}
      color={color}
      lowSample={sampleKey ? isLowSample(readNumber(payload, sampleKey)) : false}
    />
  );
}

/**
 * recharts `shape` for a period bar: `<Bar dataKey="b" shape={periodBarShape('B')} />`.
 * sampleKey names the datum field with the sample size (hatch under 30).
 */
export function periodBarShape(
  period: ChartPeriod,
  { color, sampleKey }: { color?: string; sampleKey?: string } = {},
) {
  return <PeriodBarShape period={period} color={color} sampleKey={sampleKey} />;
}
