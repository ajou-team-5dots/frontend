'use client';

import { useRef, useState } from 'react';
import { ComposedChart, Line, ReferenceArea, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { DATAVIZ, STROKE } from '@/styles/tokens';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  readNumber,
  type ChartConfig,
} from '../parts/chart-config';
import { ChartAxisTick, useReportTickWidth } from '../parts/chart-axis-tick';
import { ChartBar } from '../parts/bar';
import { ChartContainer } from '../parts/chart-container';
import { chartActiveDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { ChartPlotWidth, bandBarSize } from './chart-band';
import { ChartEmpty } from './chart-empty';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks } from './chart-scale';

/** One date: an amount (bar, left axis) and a rate in percent (line, right axis). */
export interface BarLineDatum {
  date: string;
  /** e.g. encounters. Under 30 draws the bar as low-sample. */
  count: number;
  /** e.g. player deaths per 100 encounters, in percent (3.1 = 3.1%). */
  rate: number | null;
}

/** Figma 326:1049 Plot 230, the x label row (8 + 20) inside the svg (bars are band-centered). */
const PLOT_HEIGHT = 230;
/** Bars 60% of each date (Figma 12.24 wide at a 20.4 pitch). */
const BAR_SHARE = 0.6;
/** Before the plot is measured: (100% − 2 × 20%) = 60%, rounded to whole pixels by recharts. */
const BAR_CATEGORY_GAP = '20%';
/** Both axes use 3 steps so the right ticks sit on the left grid lines (one grid only). */
const AXIS_SEGMENTS = 3;

interface RateTickProps {
  formatRate: (value: number) => string;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
}

/**
 * Right-axis tick: AK/Caption in the line color (viz/outcome/death), left-aligned 8 right of the
 * plot. ChartAxisTick right-aligns (left axis), so the right axis passes this as ChartYAxis tick.
 * Reports its width, so a long rate widens the right label column too.
 */
function RateTick({ x, y, payload, formatRate }: RateTickProps) {
  const ref = useRef<SVGTextElement>(null);
  const text = typeof payload?.value === 'number' ? formatRate(payload.value) : '';
  useReportTickWidth(ref, text);
  if (x == null || y == null || typeof payload?.value !== 'number') return null;
  return (
    <text
      ref={ref}
      x={x}
      y={y}
      textAnchor="start"
      dominantBaseline="central"
      className="fill-ak-viz-outcome-death text-ak-caption"
    >
      {text}
    </text>
  );
}

interface BarLineChartProps {
  /** Accessible name of the chart, e.g. "교전 수와 플레이어 사망 비율". */
  label: string;
  data: readonly BarLineDatum[];
  /** Bar metric name; the legend adds " · 왼쪽 축". */
  countLabel?: string;
  /** Line metric name; the legend adds " · 오른쪽 축". */
  rateLabel?: string;
  formatCount?: (value: number) => string;
  formatRate?: (value: number) => string;
  /** Axis tops (3 equal steps). Default: rounded up from the data. */
  countMax?: number;
  rateMax?: number;
  patches?: readonly ChartPatch[];
  /** The card's patch checkbox. */
  showPatches?: boolean;
  /** Queried days inside a padded 7-day range, as a viz/emphasis/band band. */
  highlight?: ChartDateRange;
  defaultTooltipIndex?: number;
}

/**
 * Figma Chart / 추이 / 막대 + 선 복합(이중 축) (326:1049): amount as viz/emphasis/muted bars on
 * the left axis and a rate as a 2.5 viz/outcome/death line on the right axis, whose labels take
 * the line color. One grid (left axis); both axes from 0 with 4 ticks. Legend names the axis
 * ("지표 · 축 위치"). Same patch, band and 7-day rules as the small multiples.
 */
export function BarLineChart({
  label,
  data,
  countLabel = '교전 수',
  rateLabel = '사망 비율',
  formatCount: formatCountValue = (value) => `${formatCount(value)}회`,
  formatRate = (value) => `${value.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%`,
  countMax,
  rateMax,
  patches = [],
  showPatches = true,
  highlight,
  defaultTooltipIndex,
}: BarLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const [plotWidth, setPlotWidth] = useState<number>();
  const config: ChartConfig = {
    count: { label: countLabel, color: DATAVIZ.emphasis.muted, marker: 'bar' },
    rate: { label: rateLabel, color: DATAVIZ.outcome.death, marker: 'line' },
  };
  const countTicks = axisTicks(
    countMax,
    Math.max(0, ...data.map((datum) => datum.count)),
    AXIS_SEGMENTS,
  );
  const rateTicks = axisTicks(
    rateMax,
    Math.max(0, ...data.map((datum) => datum.rate ?? 0)),
    AXIS_SEGMENTS,
  );
  const edgeTicks = data.length > 1 ? [data[0].date, data[data.length - 1].date] : [];
  const format = (value: number, key: string) =>
    key === 'rate' ? formatRate(value) : formatCountValue(value);
  return (
    <ChartContainer config={config} label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem
          label={`${countLabel} · 왼쪽 축`}
          shape="bar"
          markerClassName="text-ak-viz-emphasis-muted"
        />
        <LegendItem
          label={`${rateLabel} · 오른쪽 축`}
          shape="line"
          markerClassName="text-ak-viz-outcome-death"
        />
      </div>
      {data.length === 0 ? (
        <ChartEmpty height={PLOT_HEIGHT} />
      ) : (
        <ComposedChart
          responsive
          width="100%"
          height={PLOT_HEIGHT}
          data={[...data]}
          barSize={bandBarSize(plotWidth, data.length, BAR_SHARE)}
          barCategoryGap={BAR_CATEGORY_GAP}
          margin={CHART_GEOMETRY.margin}
        >
          <ChartYAxis yAxisId="left" ticks={countTicks} />
          <ChartYAxis
            yAxisId="right"
            orientation="right"
            grid={false}
            ticks={rateTicks}
            tick={<RateTick formatRate={formatRate} />}
          />
          {/* Bars are band-centered, so this axis centers the first and last date under them. */}
          <XAxis
            dataKey="date"
            ticks={edgeTicks}
            height={CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={CHART_GEOMETRY.tickGap}
            interval={0}
            tick={<ChartAxisTick axis="x" />}
          />
          {highlight && (
            <ReferenceArea
              yAxisId="left"
              x1={highlight.from}
              x2={highlight.to}
              fill={DATAVIZ.emphasis.band}
              fillOpacity={1}
              stroke="none"
            />
          )}
          <ChartBar
            yAxisId="left"
            dataKey="count"
            barType="muted"
            sampleKey="count"
            showValue={false}
          />
          {showPatches &&
            patches.map((patch) => (
              <ChartPatchLine key={patch.date} yAxisId="left" x={patch.date} />
            ))}
          <Line
            yAxisId="right"
            dataKey="rate"
            stroke={DATAVIZ.outcome.death}
            strokeWidth={STROKE.chartLine}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={chartActiveDot()}
            {...NO_ANIMATION}
          />
          <ChartTooltip
            cursor="band"
            defaultIndex={defaultTooltipIndex}
            formatTitle={(date) => String(date)}
            formatValue={(value, key) => format(value, key)}
          />
          <ChartPlotWidth onChange={setPlotWidth} />
          <ChartAnnouncer
            describe={(date, points) =>
              [
                String(date),
                ...(['count', 'rate'] as const).flatMap((key) => {
                  const value = readNumber(points[0], key);
                  return value == null ? [] : [`${config[key].label} ${format(value, key)}`];
                }),
              ].join(', ')
            }
            onAnnounce={setAnnouncement}
          />
        </ComposedChart>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
