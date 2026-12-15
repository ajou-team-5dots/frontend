'use client';

import { useRef, useState } from 'react';
import {
  Bar,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  type DotItemDotProps,
} from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, OPACITY, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  isLowSample,
  readNumber,
  type ChartConfig,
} from '../parts/chart-config';
import { ChartAxisTick, useReportTickWidth } from '../parts/chart-axis-tick';
import { ChartBar } from '../parts/bar';
import { ChartContainer } from '../parts/chart-container';
import { chartActiveDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { PeriodBarRect, periodBarShape } from '../parts/period-bar';
import type { ChartLineViewBox } from '../parts/reference-line';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { ChartPlotWidth, bandBarSize } from './chart-band';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks, labelDates } from './chart-scale';

/**
 * One date: an amount (bar, left axis) and a rate (line, right axis). With the compare period B,
 * the same Day N of B rides along (Day N of the view = Day N of B; SCREEN_API_GUIDE.md 5장).
 */
export interface BarLineDatum {
  date: string;
  /** That day's encounters (not a rolling sum). Under 30 draws the day's point faded. */
  count: number;
  /** That day's player deaths per 100 encounters (0.50); null on a day without encounters. */
  rate: number | null;
  /** B's Day N date (MM/DD), the second x label line. Absent: B has no such day (or no B). */
  compareDate?: string;
  /** B's encounters on its Day N. */
  compareCount?: number;
  /** B's deaths per 100 encounters on its Day N; null without encounters. */
  compareRate?: number | null;
}

/**
 * Figma 326:1049 Plot 254: axis units on top (18), the top grid line at 30.6 and the baseline at
 * 245, date labels 8 under it (they run past the Plot frame in Figma). Here: the unit row, 8,
 * then the svg (plot inset 4 + plot + x label row 8 + 20, bars are band-centered).
 */
const SVG_HEIGHT = 247;
// Figma 1451:11475 (기간 비교): A and B bars 32 wide, 4 apart, the pair centered on the day; two
// date lines under the baseline (A over B, 8 below it); B's line 2 wide in compare-ink, dashed 6/4
// over a 5 wide bg/surface halo; B's points hollow (compare-ink ring 1.5 around a 2.5 hole); a B
// point on A's point rings it (r 7 with a 5.6 hole). Hard values in Figma (no token).
const PAIR_BAR_WIDTH = SPACE['32'];
const PAIR_GAP = SPACE['4'];
const COMPARE_LINE_WIDTH = 2;
const COMPARE_LINE_DASH = '6 4';
const COMPARE_HALO_WIDTH = 5;
const POINT_RADIUS = 4;
const HOLE_RADIUS = 2.5;
const COINCIDE_RING_RADIUS = 6.25;
/** B patch line: 1px compare-ink dashed 2/3 (Figma "patch line · 비교 11.17"). */
const COMPARE_PATCH_DASH = '2 3';
/** The B patch line starts 8 above the top grid line (Figma: y 24, top grid 32). */
const COMPARE_PATCH_OVERHANG = SPACE['8'];
/** x label row with two date lines: tickGap 8 + two AK/Caption lines. */
const TWO_LINE_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + TYPOGRAPHY.caption.lineHeight * 2;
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

/**
 * A's point: filled viz/outcome/death; a day under 30 encounters is Faded (Marker Fill=Faded: a
 * bg/surface hole at 60% over the point), Figma "Marker A 11/27 (교전 30회 미만)".
 */
function ViewDot({ cx, cy, payload }: Pick<DotItemDotProps, 'cx' | 'cy' | 'payload'>) {
  if (cx == null || cy == null) return null;
  const faded = isLowSample(readNumber(payload, 'count'));
  return (
    <g data-period="A" data-sample={faded ? 'low' : undefined}>
      <circle cx={cx} cy={cy} r={POINT_RADIUS} fill={DATAVIZ.outcome.death} />
      {faded && (
        <circle
          cx={cx}
          cy={cy}
          r={HOLE_RADIUS}
          fill={COLOR.bg.surface}
          fillOpacity={1 - OPACITY.lowSample}
        />
      )}
    </g>
  );
}

/**
 * B's point: a hollow compare-ink ring; on A's point (same value) a wider ring around it. A B day
 * under 30 encounters is Faded like A's (the analysis rule for both periods; Figma has no B
 * low-sample point): compare-ink with a bg/surface hole at 60%.
 */
function CompareDot({ cx, cy, payload }: Pick<DotItemDotProps, 'cx' | 'cy' | 'payload'>) {
  if (cx == null || cy == null) return null;
  const rate = readNumber(payload, 'rate');
  const onView = rate != null && rate === readNumber(payload, 'compareRate');
  if (onView) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={COINCIDE_RING_RADIUS}
        // Filled bg/surface like Figma's hole, so a white gap rings A's point drawn over it.
        fill={COLOR.bg.surface}
        stroke={DATAVIZ.period.compareInk}
        strokeWidth={STROKE.icon}
        data-period="B"
        data-on-view
      />
    );
  }
  if (isLowSample(readNumber(payload, 'compareCount'))) {
    return (
      <g data-period="B" data-sample="low">
        <circle cx={cx} cy={cy} r={POINT_RADIUS} fill={DATAVIZ.period.compareInk} />
        <circle
          cx={cx}
          cy={cy}
          r={HOLE_RADIUS}
          fill={COLOR.bg.surface}
          fillOpacity={1 - OPACITY.lowSample}
        />
      </g>
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={POINT_RADIUS - STROKE.icon / 2}
      fill={COLOR.bg.surface}
      stroke={DATAVIZ.period.compareInk}
      strokeWidth={STROKE.icon}
      data-period="B"
    />
  );
}

interface ViewBarShapeProps {
  // Filled in by recharts when it clones the shape element.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: unknown;
}

/**
 * A's bar. recharts keeps B's slot on every date, so on a date without B (padded days before
 * the view, days past B's end) A's bar moves half a slot right and sits centered on the date.
 */
function ViewBarShape({ x = 0, y = 0, width = 0, height = 0, payload }: ViewBarShapeProps) {
  const alone =
    typeof payload === 'object' && payload !== null && !Reflect.get(payload, 'compareDate');
  return (
    <PeriodBarRect
      period="A"
      x={alone ? x + (width + PAIR_GAP) / 2 : x}
      y={y}
      width={width}
      height={height}
    />
  );
}

const viewDot = ({ cx, cy, payload, index }: DotItemDotProps) => (
  <ViewDot key={index} cx={cx} cy={cy} payload={payload} />
);
const compareDot = ({ cx, cy, payload, index }: DotItemDotProps) => (
  <CompareDot key={index} cx={cx} cy={cy} payload={payload} />
);

interface DateTickProps {
  compareDates: ReadonlyMap<string, string>;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
}

/** Two date lines under the baseline: A (viz/axis/label) over B's Day N (compare-text). */
function DateTick({ compareDates, x, y, payload }: DateTickProps) {
  if (x == null || y == null) return null;
  const date = String(payload?.value ?? '');
  const compareDate = compareDates.get(date);
  const top = Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <g className="text-ak-caption" data-part="date-tick">
      <text
        x={x}
        y={top}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-axis-label"
      >
        {date}
      </text>
      {compareDate && (
        <text
          x={x}
          y={top + TYPOGRAPHY.caption.lineHeight}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-viz-period-compare-text"
        >
          {compareDate}
        </text>
      )}
    </g>
  );
}

interface ComparePatchShapeProps {
  // Filled in by recharts (ReferenceLine shape): the line's ends and its stroke props.
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

/** B's patch line from 8 above the plot top down to the baseline. */
function ComparePatchShape({ x1, y1, x2, y2 }: ComparePatchShapeProps) {
  if (x1 == null || y1 == null || x2 == null || y2 == null) return <g />;
  return (
    <line
      x1={x1}
      x2={x2}
      y1={Math.min(y1, y2) - COMPARE_PATCH_OVERHANG}
      y2={Math.max(y1, y2)}
      stroke={DATAVIZ.period.compareInk}
      strokeWidth={BORDER_WIDTH.thin}
      strokeDasharray={COMPARE_PATCH_DASH}
      data-part="compare-patch"
    />
  );
}

/** "비교 B · 11/17 패치": AK/Caption compare-text, 6 right of the line, above the plot top. */
function ComparePatchLabel({ text, viewBox }: { text: string; viewBox?: ChartLineViewBox }) {
  if (viewBox?.x == null || viewBox.y == null) return null;
  return (
    <text
      x={viewBox.x + CHART_GEOMETRY.referenceLabelGap}
      y={viewBox.y - CHART_GEOMETRY.patchLabelGap - CHART_GEOMETRY.captionHalfLine}
      dominantBaseline="central"
      className="fill-ak-viz-period-compare-text text-ak-caption"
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
  /**
   * B's patches at the A date where B's day sits (Day N), drawn as compare-ink lines with their
   * label ("비교 B · 11/17 패치") above the plot.
   */
  comparePatches?: readonly ChartPatch[];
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
  comparePatches = [],
  showPatches = true,
  highlight,
  defaultTooltipIndex,
  plotHeight = SVG_HEIGHT,
}: BarLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const [plotWidth, setPlotWidth] = useState<number>();
  const compareDates = new Map(
    data.flatMap((datum) => (datum.compareDate ? [[datum.date, datum.compareDate] as const] : [])),
  );
  const hasCompare = compareDates.size > 0;
  const config: ChartConfig = hasCompare
    ? {
        count: { label: `${countLabel} · 조회 A`, color: DATAVIZ.period.current, marker: 'bar' },
        compareCount: {
          label: `${countLabel} · 비교 B`,
          color: DATAVIZ.period.compareInk,
          marker: 'bar',
        },
        rate: { label: `${rateLabel} · 조회 A`, color: DATAVIZ.outcome.death, marker: 'line' },
        compareRate: {
          label: `${rateLabel} · 비교 B`,
          color: DATAVIZ.period.compareInk,
          marker: 'dash',
        },
      }
    : {
        count: { label: countLabel, color: DATAVIZ.period.current, marker: 'bar' },
        rate: { label: rateLabel, color: DATAVIZ.outcome.death, marker: 'line' },
      };
  const countTicks = axisTicks(
    countMax,
    Math.max(0, ...data.flatMap((datum) => [datum.count, datum.compareCount ?? 0])),
    AXIS_SEGMENTS,
  );
  const rateTicks = axisTicks(
    rateMax,
    Math.max(0, ...data.flatMap((datum) => [datum.rate ?? 0, datum.compareRate ?? 0])),
    AXIS_SEGMENTS,
  );
  const dateTicks = labelDates(
    data.map((datum) => datum.date),
    X_LABELS,
  );
  const format = (value: number, key: string) =>
    key === 'rate' || key === 'compareRate' ? formatRate(value) : formatCountValue(value);
  // One bar, or the A·B pair: at most 60% of a date either way.
  const band = bandBarSize(plotWidth, data.length, BAR_MAX_SHARE);
  const barSize = hasCompare
    ? Math.min(PAIR_BAR_WIDTH, band == null ? PAIR_BAR_WIDTH : (band - PAIR_GAP) / 2)
    : Math.min(BAR_WIDTH, band ?? BAR_WIDTH);
  const shownComparePatches = showPatches ? comparePatches : [];
  // The halo only follows B's line off the baseline (Figma "line halo · 비교 B" stops where B
  // runs along 0), so it does not cut the bottoms of the bars.
  const rows = data.map((datum, i) => {
    const offBaseline = [data[i - 1], datum, data[i + 1]].some(
      (near) => (near?.compareRate ?? 0) > 0,
    );
    return { ...datum, compareHalo: offBaseline ? datum.compareRate : null };
  });
  const seriesKeys = hasCompare
    ? (['count', 'compareCount', 'rate', 'compareRate'] as const)
    : (['count', 'rate'] as const);
  return (
    // Legend to plot: 16 (326:1049), 12 with B (Figma 1451:11475).
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col', hasCompare ? 'gap-ak-12' : 'gap-ak-16')}
    >
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem
          label={`${countLabel} · 왼쪽 축`}
          shape="bar"
          markerClassName="text-ak-viz-period-current"
        />
        <LegendItem
          label={`${rateLabel} · 오른쪽 축${hasCompare ? '(A 실선 · B 점선)' : ''}`}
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
            fill="faded"
            markerClassName="text-ak-viz-outcome-death"
          />
        )}
      </div>
      {data.length === 0 ? (
        <EmptyState height={plotHeight} />
      ) : (
        <div className="flex flex-col gap-ak-8">
          {/* Units over the axis tops: left one right-aligned with the left tick labels. */}
          <div className="flex items-start justify-between text-ak-caption whitespace-nowrap">
            <span
              className={
                hasCompare
                  ? 'text-ak-viz-period-current'
                  : 'w-(--ak-chart-y-label-width,var(--ak-space-48)) pr-ak-8 text-right text-ak-viz-axis-label'
              }
            >
              {countUnit}
            </span>
            <span className="text-ak-viz-outcome-death">{rateUnit}</span>
          </div>
          <ComposedChart
            responsive
            width="100%"
            height={plotHeight}
            data={rows}
            barSize={barSize}
            barGap={PAIR_GAP}
            barCategoryGap={BAR_CATEGORY_GAP}
            margin={{
              ...CHART_GEOMETRY.margin,
              // B patch labels sit above the plot.
              top:
                shownComparePatches.length > 0
                  ? CHART_GEOMETRY.patchMarginTop
                  : CHART_GEOMETRY.margin.top,
              bottom: 0,
            }}
          >
            {/* With B the left axis takes the A color (Figma 1451:11475 "0 · 300 · 600"). */}
            <ChartYAxis
              yAxisId="left"
              ticks={countTicks}
              labelClassName={hasCompare ? 'fill-ak-viz-period-current' : undefined}
            />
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
              height={
                hasCompare
                  ? TWO_LINE_AXIS_HEIGHT
                  : CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight
              }
              axisLine={false}
              tickLine={false}
              tickSize={0}
              tickMargin={CHART_GEOMETRY.tickGap}
              interval={0}
              tick={
                hasCompare ? <DateTick compareDates={compareDates} /> : <ChartAxisTick axis="x" />
              }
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
            {hasCompare ? (
              <Bar
                yAxisId="left"
                dataKey="count"
                fill={DATAVIZ.period.current}
                shape={<ViewBarShape />}
                {...NO_ANIMATION}
              />
            ) : (
              <ChartBar
                yAxisId="left"
                dataKey="count"
                color={DATAVIZ.period.current}
                showValue={false}
              />
            )}
            {hasCompare && (
              <Bar
                yAxisId="left"
                dataKey="compareCount"
                fill={DATAVIZ.period.compareFill}
                // Under 30 encounters that day: hatched (the analysis rule; not in Figma).
                shape={periodBarShape('B', { sampleKey: 'compareCount' })}
                {...NO_ANIMATION}
              />
            )}
            {showPatches &&
              patches.map((patch) => (
                <ChartPatchLine key={patch.date} yAxisId="left" x={patch.date} />
              ))}
            {shownComparePatches.map((patch) => (
              <ReferenceLine
                key={`B-${patch.date}`}
                yAxisId="left"
                x={patch.date}
                shape={<ComparePatchShape />}
                label={patch.label ? <ComparePatchLabel text={patch.label} /> : undefined}
              />
            ))}
            {hasCompare && (
              <Line
                yAxisId="right"
                dataKey="compareHalo"
                stroke={COLOR.bg.surface}
                strokeWidth={COMPARE_HALO_WIDTH}
                strokeLinejoin="round"
                dot={false}
                activeDot={false}
                tooltipType="none"
                legendType="none"
                {...NO_ANIMATION}
              />
            )}
            {hasCompare && (
              <Line
                yAxisId="right"
                dataKey="compareRate"
                stroke={DATAVIZ.period.compareInk}
                strokeWidth={COMPARE_LINE_WIDTH}
                strokeDasharray={COMPARE_LINE_DASH}
                strokeLinejoin="round"
                dot={compareDot}
                activeDot={chartActiveDot()}
                {...NO_ANIMATION}
              />
            )}
            <Line
              yAxisId="right"
              dataKey="rate"
              stroke={DATAVIZ.outcome.death}
              strokeWidth={STROKE.chartLine}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={viewDot}
              activeDot={chartActiveDot()}
              {...NO_ANIMATION}
            />
            <ChartTooltip
              cursor={false}
              besideBand
              defaultIndex={defaultTooltipIndex}
              formatTitle={(date) => {
                const compareDate = compareDates.get(String(date));
                return compareDate ? `${String(date)} · B ${compareDate}` : String(date);
              }}
              formatValue={(value, key) => format(value, key)}
            />
            <ChartPlotWidth onChange={setPlotWidth} />
            <ChartAnnouncer
              describe={(date, points) =>
                [
                  String(date),
                  ...seriesKeys.map((key) => {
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
