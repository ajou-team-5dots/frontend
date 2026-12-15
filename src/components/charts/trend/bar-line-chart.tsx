'use client';

import { useRef, useState } from 'react';
import { ComposedChart, Line, ReferenceArea, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { DATAVIZ, SPACE, STROKE } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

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
import { chartActiveDot, chartDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { ChartPlotWidth, bandBarSize } from './chart-band';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks, labelDates } from './chart-scale';

/** One date: an amount (bar, left axis) and a rate (line, right axis). */
export interface BarLineDatum {
  date: string;
  /** That day's encounters (not a rolling sum). Under 30 draws the day's point hollow. */
  count: number;
  /** That day's player deaths per 100 encounters (0.50); null on a day without encounters. */
  rate: number | null;
}

/**
 * Figma 326:1049 Plot 254: axis units on top (18), the top grid line at 30.6 and the baseline at
 * 245, date labels 8 under it (they run past the Plot frame in Figma). Here: the unit row, 8,
 * then the svg (plot inset 4 + plot + x label row 8 + 20, bars are band-centered).
 */
const SVG_HEIGHT = 247;
/** Bars 24 wide (Figma 23.94 at an 87.4 pitch), at most 60% of a date when dates crowd. */
const BAR_WIDTH = SPACE['24'];
const BAR_MAX_SHARE = 0.6;
/** Before the plot is measured: 24 of ≈87 ≈ 27.5% → gaps of 36% on each side. */
const BAR_CATEGORY_GAP = '36%';
/** Both axes use 2 steps (3 ticks) so the right ticks sit on the left grid lines (one grid). */
const AXIS_SEGMENTS = 2;
/** Figma labels all 7 days; longer periods get about 7 labels. */
const X_LABELS = 7;

const formatRateDefault = (value: number) =>
  value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
  /** Unit over the left axis, AK/Caption viz/axis/label (Figma 1073:17554). */
  countUnit?: string;
  /** Unit over the right axis, AK/Caption in the line color (Figma 1073:17555). */
  rateUnit?: string;
  /** Legend item for the hollow points, e.g. "표본 부족(그날 교전 30회 미만)". Omit for none. */
  lowSampleLabel?: string;
  formatCount?: (value: number) => string;
  formatRate?: (value: number) => string;
  /** Axis tops (3 equal steps). Default: rounded up from the data. */
  countMax?: number;
  rateMax?: number;
  patches?: readonly ChartPatch[];
  /** The card's patch checkbox. */
  showPatches?: boolean;
  /** Queried days inside a padded 7-day range, as a viz/emphasis/selection band. */
  highlight?: ChartDateRange;
  defaultTooltipIndex?: number;
  /** svg height (plot + date labels), to fit a card. Default Figma 247 (under the 26 unit row; date labels included). */
  plotHeight?: number;
}

/**
 * Figma Chart / 추이 / 막대 + 선 복합(이중 축) (326:1049): encounters as viz/period/current bars on
 * the left axis and deaths per 100 encounters as a 2.5 viz/outcome/death line with a point each
 * day on the right axis (0.00 | 0.50 | 1.00, no %), whose labels and unit take the line color.
 * Units over the axis tops ("(회)", "(100교전당)"); one grid (left axis), both axes from 0 with
 * 3 ticks; the baseline under bars, line and points. A day under 30 encounters gets a hollow
 * point, a day without encounters none. Legend names the axis ("지표 · 축 위치"); patch lines
 * and the queried-days band as in the small multiples. Hover: tooltip beside the date (no guide,
 * a bar chart), a missing rate reads "–".
 */
export function BarLineChart({
  label,
  data,
  countLabel = '교전 수',
  rateLabel = '100교전당 사망',
  countUnit = '(회)',
  rateUnit = '(100교전당)',
  lowSampleLabel,
  formatCount: formatCountValue = (value) => `${formatCount(value)}회`,
  formatRate = formatRateDefault,
  countMax,
  rateMax,
  patches = [],
  showPatches = true,
  highlight,
  defaultTooltipIndex,
  plotHeight = SVG_HEIGHT,
}: BarLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const [plotWidth, setPlotWidth] = useState<number>();
  const config: ChartConfig = {
    count: { label: countLabel, color: DATAVIZ.period.current, marker: 'bar' },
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
  const dateTicks = labelDates(
    data.map((datum) => datum.date),
    X_LABELS,
  );
  const format = (value: number, key: string) =>
    key === 'rate' ? formatRate(value) : formatCountValue(value);
  return (
    <ChartContainer config={config} label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem
          label={`${countLabel} · 왼쪽 축`}
          shape="bar"
          markerClassName="text-ak-viz-period-current"
        />
        <LegendItem
          label={`${rateLabel} · 오른쪽 축`}
          shape="line"
          markerClassName="text-ak-viz-outcome-death"
        />
        {showPatches && patches.length > 0 && (
          <LegendItem label="패치" shape="dash" markerClassName="text-ak-viz-annotation-patch" />
        )}
        {lowSampleLabel && (
          <LegendItem
            label={lowSampleLabel}
            shape="circle"
            fill="hollow"
            markerClassName="text-ak-viz-axis-label"
          />
        )}
      </div>
      {data.length === 0 ? (
        <EmptyState height={plotHeight} />
      ) : (
        <div className="flex flex-col gap-ak-8">
          {/* Units over the axis tops: left one right-aligned with the left tick labels. */}
          <div className="flex items-start justify-between text-ak-caption whitespace-nowrap">
            <span className="w-(--ak-chart-y-label-width,var(--ak-space-48)) pr-ak-8 text-right text-ak-viz-axis-label">
              {countUnit}
            </span>
            <span className="text-ak-viz-outcome-death">{rateUnit}</span>
          </div>
          <ComposedChart
            responsive
            width="100%"
            height={plotHeight}
            data={[...data]}
            barSize={Math.min(
              BAR_WIDTH,
              bandBarSize(plotWidth, data.length, BAR_MAX_SHARE) ?? BAR_WIDTH,
            )}
            barCategoryGap={BAR_CATEGORY_GAP}
            margin={{ ...CHART_GEOMETRY.margin, bottom: 0 }}
          >
            <ChartYAxis yAxisId="left" ticks={countTicks} />
            <ChartYAxis
              yAxisId="right"
              orientation="right"
              grid={false}
              ticks={rateTicks}
              tick={<RateTick formatRate={formatRate} />}
            />
            {/* Dates centered under their bars (all 7 in Figma; about 7 when there are more). */}
            <XAxis
              dataKey="date"
              ticks={dateTicks}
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
                fill={DATAVIZ.emphasis.selection}
                fillOpacity={1}
                stroke="none"
              />
            )}
            <ChartBar
              yAxisId="left"
              dataKey="count"
              color={DATAVIZ.period.current}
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
              dot={chartDot({ sampleKey: 'count' })}
              activeDot={chartActiveDot()}
              {...NO_ANIMATION}
            />
            <ChartTooltip
              cursor={false}
              besideBand
              defaultIndex={defaultTooltipIndex}
              formatTitle={(date) => String(date)}
              formatValue={(value, key) => format(value, key)}
            />
            <ChartPlotWidth onChange={setPlotWidth} />
            <ChartAnnouncer
              describe={(date, points) =>
                [
                  String(date),
                  ...(['count', 'rate'] as const).map((key) => {
                    const value = readNumber(points[0], key);
                    return `${config[key].label} ${value == null ? MISSING : format(value, key)}`;
                  }),
                ].join(', ')
              }
              onAnnounce={setAnnouncement}
            />
          </ComposedChart>
        </div>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
