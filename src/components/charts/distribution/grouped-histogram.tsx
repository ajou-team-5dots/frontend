'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Bar, BarChart, LabelList, XAxis } from 'recharts';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  type ChartConfig,
} from '@/components/charts/parts/chart-config';
import { ChartContainer } from '@/components/charts/parts/chart-container';
import { labelBox, stackLabels } from '@/components/charts/parts/label-collision';
import { estimateLabelWidth } from '@/components/charts/parts/stack-segment';
import { periodBarShape } from '@/components/charts/parts/period-bar';
import { ChartPlotWidth, bandBarSize } from '@/components/charts/trend/chart-band';
import { ChartTooltip } from '@/components/charts/parts/tooltip';
import { ChartYAxis } from '@/components/charts/parts/y-axis';
import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { formatFixed, formatPercent, niceMax, ticksTo } from './scale';

/** Each group sums to 100%, so the axis never needs to go past it. */
const PERCENT_TOP = 100;

/**
 * Bar label as the analysis dashboard writes it (monster.js m910): one decimal under 10%, whole
 * numbers from 10% ("9.4%", "20%").
 */
function formatBarPercent(value: number): string {
  return `${formatFixed(value, value < 10 ? 1 : 0)}%`;
}

/** One period's histogram of a group: its size, median and % per bin (in bin order). */
export interface HistogramSeries {
  /** Encounters in the group. Under 30 hatches its bars. */
  count: number;
  /** null without encounters ("–"). */
  median: number | null;
  /** % of the group in each bin, in the order of `bins`; the group sums to 100. */
  pct: readonly number[];
}

/** One row (e.g. 처치): the view A and, when there is one, the compare period B. */
export interface HistogramRow {
  key: string;
  /** AK/Label/S-Strong text/primary, e.g. "처치". */
  label: string;
  current: HistogramSeries;
  /** null or absent: no B (no B bars, no B text). */
  compare?: HistogramSeries | null;
}

interface GroupedHistogramProps {
  /** Accessible name of the chart (role="figure"), e.g. "처치 여부별 교전 지속 시간". */
  label: string;
  /** Bin names under the last row, e.g. "1초 미만". */
  bins: readonly string[];
  rows: readonly HistogramRow[];
  /** Unit after the median. */
  medianUnit?: string;
  /** Top of the % axis, shared by every row. Default: a nice number over the largest bar. */
  max?: number;
  /** Value labels only on bars at or above this % (Figma: 3% 미만 구간은 마우스를 올려 확인). */
  labelMin?: number;
  className?: string;
}

// Figma 1451:11623 Plot: each row's text line (18), the top grid 18 under it, 114 to the
// baseline; the next row 20 under the baseline; bin names 8 under the last baseline. Bars 28
// wide, A and B 4 apart, the pair centered in its bin (82.6 at 743): 28 is 33.9% of a bin.
const ROW_TEXT_GAP = TYPOGRAPHY.caption.lineHeight;
const ROW_PLOT_HEIGHT = 114;
const PERIOD_BAR_SHARE = 0.339;
const PERIOD_BAR_GAP = SPACE['4'];
const BIN_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + TYPOGRAPHY.caption.lineHeight;
/** Label backing: bg/surface 14 high, 2 wider than the text each side (Figma "label backing"). */
const LABEL_BACKING_HEIGHT = 14;
const LABEL_BACKING_PAD = SPACE['2'];
/**
 * Figma 789 frames (1451:11623, 1451:11856): the plot starts at 44 and the y labels end at 38, not
 * the Y Axis part's 48 / 40. Only these frames; the other charts keep 48 / 40.
 */
const Y_AXIS_WIDTH = SPACE['40'] + SPACE['4'];
const Y_TICK_MARGIN = SPACE['6'];
/** The label's 18 line box sits right on the bar (Figma 1451:11623: "20%" box ends at the bar). */
const LABEL_GAP = 0;

/** Value labels this close (px) count as colliding (#89). */
const PAIR_LABEL_CLEAR = SPACE['2'];

interface PeriodValueLabelProps {
  period: 'A' | 'B';
  labelMin: number;
  /** Vertical shift of every value label of the row (A, B per bin) from stackLabels. */
  shifts: readonly number[];
  index?: number;
  // Filled in by recharts when it clones the label element.
  x?: number | string;
  y?: number | string;
  width?: number | string;
  value?: number | string;
}

/**
 * Bar value 4 above the bar: A AK/Label/S-Strong viz/period/current, B AK/Caption
 * viz/period/compare-text, on a bg/surface backing so grid lines do not cross the text.
 */
function PeriodValueLabel({
  period,
  labelMin,
  shifts,
  index,
  x,
  y,
  width,
  value,
}: PeriodValueLabelProps) {
  const textRef = useRef<SVGTextElement>(null);
  const [textWidth, setTextWidth] = useState(0);
  const shown = typeof value === 'number' && value >= labelMin;
  const text = shown ? formatBarPercent(value) : '';
  useLayoutEffect(() => {
    let mounted = true;
    const measure = () => {
      if (mounted) setTextWidth(textRef.current?.getBBox().width ?? 0);
    };
    measure();
    document.fonts.ready.then(measure).catch(() => {});
    return () => {
      mounted = false;
    };
  }, [text]);
  if (!shown || x == null || y == null) return null;
  const cx = Number(x) + Number(width ?? 0) / 2;
  const shift = index == null ? 0 : (shifts[index * 2 + (period === 'A' ? 0 : 1)] ?? 0);
  const middle = Number(y) - LABEL_GAP - CHART_GEOMETRY.captionHalfLine + shift;
  return (
    <g data-part="value-label" data-period={period}>
      {textWidth > 0 && (
        <rect
          x={cx - textWidth / 2 - LABEL_BACKING_PAD}
          y={middle - LABEL_BACKING_HEIGHT / 2}
          width={textWidth + LABEL_BACKING_PAD * 2}
          height={LABEL_BACKING_HEIGHT}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={textRef}
        x={cx}
        y={middle}
        textAnchor="middle"
        dominantBaseline="central"
        className={
          period === 'A'
            ? 'fill-ak-viz-period-current text-ak-label-s-strong'
            : 'fill-ak-viz-period-compare-text text-ak-caption'
        }
      >
        {text}
      </text>
    </g>
  );
}

/** Bin names this close (px) count as running into the next one (#89). */
const BIN_LABEL_CLEAR = SPACE['4'];

/** A bin name in two lines where the bins are narrow: after "–" ("20–" / "30초") or at a space. */
export function binLines(bin: string): [string] | [string, string] {
  const space = bin.lastIndexOf(' ');
  if (space > 0) return [bin.slice(0, space), bin.slice(space + 1)];
  const dash = bin.indexOf('–');
  if (dash > 0 && dash < bin.length - 1) return [bin.slice(0, dash + 1), bin.slice(dash + 1)];
  return [bin];
}

interface BinTickProps {
  /** Bin names in two lines (binLines). */
  wrap: boolean;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
}

/**
 * Bin name under the last row (as ChartAxisTick: AK/Caption viz/axis/label, the line box top at
 * the tick); where the bins are too narrow for the longest name, every name takes two lines.
 */
function BinTick({ wrap, x, y, payload }: BinTickProps) {
  if (x == null || y == null) return null;
  const bin = String(payload?.value ?? '');
  const lines = wrap ? binLines(bin) : [bin];
  return (
    <text
      x={x}
      y={Number(y) + CHART_GEOMETRY.captionHalfLine}
      textAnchor="middle"
      dominantBaseline="central"
      className="fill-ak-viz-axis-label text-ak-caption"
    >
      {lines.map((line, i) => (
        <tspan key={line} x={x} dy={i === 0 ? 0 : TYPOGRAPHY.caption.lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/** "A 1,210회 · 중앙값 1.4초". */
function seriesText(period: 'A' | 'B', series: HistogramSeries, unit: string): string {
  const median = series.median == null ? '–' : `${formatFixed(series.median, 1)}${unit}`;
  return `${period} ${formatCount(series.count)}회 · 중앙값 ${median}`;
}

/**
 * Figma Chart / 기간 비교 / 히스토그램 두 줄 (1451:11623): one row per group (처치 · 미처치), each
 * with its own A · B bars per bin (each bar the % of its own group and period), one % axis for
 * every row. A row's line names it, then A's size and median (AK/Label/S-Strong
 * viz/period/current) and B's (AK/Caption compare-text), 12 apart. Bars under labelMin have no
 * label; hovering a bin shows its A and B values. Without B only A's bars and text.
 */
export function GroupedHistogram({
  label,
  bins,
  rows,
  medianUnit = '초',
  max,
  labelMin = 3,
  className,
}: GroupedHistogramProps) {
  const [plotWidth, setPlotWidth] = useState<number>();
  if (bins.length === 0 || rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={ROW_TEXT_GAP * 2 + ROW_PLOT_HEIGHT + BIN_AXIS_HEIGHT} />
      </div>
    );
  }
  const largest = Math.max(
    0,
    ...rows.flatMap((row) => [...row.current.pct, ...(row.compare?.pct ?? [])]),
  );
  const top = max ?? Math.min(PERCENT_TOP, niceMax(largest));
  const barSize = bandBarSize(plotWidth, bins.length, PERIOD_BAR_SHARE);
  // Bins too narrow for the longest name on one line: every name in two lines, the axis a line
  // taller (1280–1440 screens).
  const wrapBins =
    plotWidth != null &&
    Math.max(...bins.map((bin) => estimateLabelWidth(bin, TYPOGRAPHY.caption.fontSize))) >
      plotWidth / bins.length - BIN_LABEL_CLEAR;
  const binAxisHeight = BIN_AXIS_HEIGHT + (wrapBins ? TYPOGRAPHY.caption.lineHeight : 0);
  return (
    <div role="figure" aria-label={label} className={cn('flex flex-col gap-ak-20', className)}>
      {rows.map((row, rowIndex) => {
        const last = rowIndex === rows.length - 1;
        const { compare } = row;
        const data = bins.map((bin, i) => ({
          bin,
          a: row.current.pct[i] ?? 0,
          aN: row.current.count,
          ...(compare ? { b: compare.pct[i] ?? 0, bN: compare.count } : {}),
        }));
        // Every value label's box (A, B per bin, the plot's px), so none overlaps another: a pair
        // and its neighbours alike (stackLabels). Before the plot is measured, Figma's places.
        const band = plotWidth ? plotWidth / bins.length : 0;
        const bar = barSize ?? 0;
        const labelShifts = band
          ? stackLabels(
              data.flatMap((datum, i) =>
                (['A', 'B'] as const).map((period) => {
                  const v = period === 'A' ? datum.a : datum.b;
                  if (v == null || v < labelMin) return null;
                  const center =
                    band * (i + 0.5) +
                    (compare ? ((period === 'A' ? -1 : 1) * (bar + PERIOD_BAR_GAP)) / 2 : 0);
                  const barTop = ROW_TEXT_GAP + (1 - v / top) * ROW_PLOT_HEIGHT;
                  return labelBox(
                    center,
                    barTop - LABEL_GAP - CHART_GEOMETRY.captionHalfLine,
                    estimateLabelWidth(
                      formatBarPercent(v),
                      period === 'A'
                        ? TYPOGRAPHY.label.sStrong.fontSize
                        : TYPOGRAPHY.caption.fontSize,
                    ),
                    TYPOGRAPHY.caption.lineHeight,
                  );
                }),
              ),
              { gap: PAIR_LABEL_CLEAR, minTop: 0, maxBottom: ROW_TEXT_GAP + ROW_PLOT_HEIGHT },
            ).shifts
          : [];
        const config: ChartConfig = {
          a: { label: `${row.label} · 조회 A`, color: DATAVIZ.period.current, marker: 'bar' },
          b: { label: `${row.label} · 비교 B`, color: DATAVIZ.period.compareInk, marker: 'bar' },
        };
        return (
          <div key={row.key} className="flex flex-col" data-row={row.key}>
            <p className="flex items-center gap-ak-12 whitespace-nowrap">
              <span className="text-ak-label-s-strong text-ak-text-primary">{row.label}</span>
              <span className="text-ak-label-s-strong text-ak-viz-period-current">
                {seriesText('A', row.current, medianUnit)}
              </span>
              {compare && (
                <span className="text-ak-caption text-ak-viz-period-compare-text">
                  {seriesText('B', compare, medianUnit)}
                </span>
              )}
            </p>
            <ChartContainer config={config} label={`${label} · ${row.label}`}>
              <BarChart
                responsive
                width="100%"
                height={ROW_TEXT_GAP + ROW_PLOT_HEIGHT + (last ? binAxisHeight : 0)}
                data={data}
                barGap={PERIOD_BAR_GAP}
                barSize={barSize ?? `${(PERIOD_BAR_SHARE * 100) / bins.length}%`}
                margin={{ top: ROW_TEXT_GAP, right: SPACE['2'], bottom: 0, left: 0 }}
              >
                <ChartYAxis
                  max={top}
                  ticks={ticksTo(top)}
                  formatValue={formatPercent}
                  width={Y_AXIS_WIDTH}
                  tickMargin={Y_TICK_MARGIN}
                />
                <XAxis
                  dataKey="bin"
                  hide={!last}
                  height={binAxisHeight}
                  axisLine={false}
                  tickLine={false}
                  tickSize={0}
                  tickMargin={CHART_GEOMETRY.tickGap}
                  interval={0}
                  tick={<BinTick wrap={wrapBins} />}
                />
                <Bar
                  dataKey="a"
                  name={config.a.label}
                  fill={DATAVIZ.period.current}
                  shape={periodBarShape('A', { sampleKey: 'aN' })}
                  {...NO_ANIMATION}
                >
                  <LabelList
                    dataKey="a"
                    content={
                      <PeriodValueLabel period="A" labelMin={labelMin} shifts={labelShifts} />
                    }
                  />
                </Bar>
                {compare && (
                  <Bar
                    dataKey="b"
                    name={config.b.label}
                    fill={DATAVIZ.period.compareFill}
                    shape={periodBarShape('B', { sampleKey: 'bN' })}
                    {...NO_ANIMATION}
                  >
                    <LabelList
                      dataKey="b"
                      content={
                        <PeriodValueLabel period="B" labelMin={labelMin} shifts={labelShifts} />
                      }
                    />
                  </Bar>
                )}
                <ChartTooltip
                  cursor={false}
                  rowOrder="config"
                  formatValue={(value) => `${formatFixed(value, 1)}%`}
                />
                {rowIndex === 0 && <ChartPlotWidth onChange={setPlotWidth} />}
              </BarChart>
            </ChartContainer>
          </div>
        );
      })}
    </div>
  );
}
