'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Bar, BarChart, LabelList, XAxis } from 'recharts';

import { ChartBar } from '@/components/charts/parts/bar';
import { ChartAxisTick } from '@/components/charts/parts/chart-axis-tick';
import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  isLowSample,
  vizTextClass,
  type ChartConfig,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { ChartContainer } from '@/components/charts/parts/chart-container';
import { periodBarShape } from '@/components/charts/parts/period-bar';
import { ChartPlotWidth, bandBarSize } from '@/components/charts/trend/chart-band';
import { ChartTooltip } from '@/components/charts/parts/tooltip';
import { ChartYAxis } from '@/components/charts/parts/y-axis';
import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { formatFixed, formatPercent, niceMax, ticksTo } from './scale';

/** One of the two groups compared (e.g. 처치 / 미처치). */
export interface HistogramGroup {
  /** Data key of the group's % in each bin. */
  key: string;
  label: string;
  /** A Data Viz color, e.g. DATAVIZ.outcome.kill. */
  color: DataVizColor;
  /** Group size (encounters). Under 30 draws the group in viz/low-sample. */
  count: number;
  /** Share of all encounters, %. */
  /** null when there are no encounters at all: "–" in the legend. */
  share: number | null;
  /** Median of the binned measure, shown in the legend. */
  /** null when the group has no encounters: "–" in the legend (not 0.0). */
  median: number | null;
}

/** One bin: its label and, per group key, the % of that group in the bin (each group sums 100). */
export interface HistogramBin {
  bin: string;
  [groupKey: string]: string | number;
}

interface GroupedHistogramProps {
  /** Accessible name of the chart (role="figure"), e.g. "처치 여부별 교전 지속 시간". */
  label: string;
  bins: readonly HistogramBin[];
  /** Usually two groups. Bars are drawn side by side in this order. */
  groups: readonly HistogramGroup[];
  /** Unit after the median in the legend. */
  medianUnit?: string;
  /**
   * Top of the % axis (ticks 0 · half · max). Default: a nice number above the largest bar, at
   * most 100 (each group sums to 100%).
   */
  max?: number;
  /** Value labels only on bars at or above this % (component 326:1585 shows ≥ 3%). */
  labelMin?: number;
  /** Plot height, px (Figma Plot 230). */
  height?: number;
  className?: string;
}

// Figma 326:1585 Plot 230: top grid (100%) at y 6, baseline (0%) at y 190, x labels 8 under it,
// bar area ends 8 from the right. x label row = tickGap 8 + X Axis Labels frame 20.
const X_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight;
const PLOT_MARGIN = { top: SPACE['6'], right: SPACE['8'], bottom: SPACE['12'], left: 0 };
// Bars 24 wide at 700 with 4 between. Figma's 24 is 33.1% of its 72.4 bin (9 bins, 40 y column);
// with the 48 y column the bin is 71.6, so the bar is 33.54% of it (Figma 오타 판단). recharts
// rounds a size it derives from barCategoryGap, so the size is a % of the plot width instead.
const BAR_GAP = SPACE['4'];
const BAR_SHARE_OF_BIN = 33.54;
/** Each group sums to 100%, so the axis never needs to go past it. */
const PERCENT_TOP = 100;

function legendLabel(group: HistogramGroup, unit: string): string {
  const fixed = (value: number | null) => (value == null ? '–' : formatFixed(value, 1));
  return `${group.label} ${formatCount(group.count)}회 · ${fixed(group.share)}% · 중앙 ${fixed(group.median)}${unit}`;
}

/**
 * Bar label as the analysis dashboard writes it (monster.js m910): one decimal under 10%, whole
 * numbers from 10% ("9.4%", "20%").
 */
function formatBarPercent(value: number): string {
  return `${formatFixed(value, value < 10 ? 1 : 0)}%`;
}

/** Group color, or viz/low-sample when the group has fewer than 30 encounters. */
function groupColor(group: HistogramGroup): DataVizColor {
  return isLowSample(group.count) ? DATAVIZ.lowSample : group.color;
}

/**
 * Figma Chart / 분포와 비교 / 묶은 히스토그램 (326:1585): two groups side by side per bin, each
 * bar the % of its own group (so groups of very different size compare). The legend gives each
 * group's n, share and median. Bars under labelMin have no label; the tooltip shows them.
 */
export function GroupedHistogram({
  label,
  bins,
  groups,
  medianUnit = '초',
  max,
  labelMin = 3,
  height = 230,
  className,
}: GroupedHistogramProps) {
  if (bins.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={height} />
      </div>
    );
  }
  const largest = Math.max(
    0,
    ...bins.flatMap((bin) => groups.map((group) => Number(bin[group.key]) || 0)),
  );
  const top = max ?? Math.min(PERCENT_TOP, niceMax(largest));
  const config: ChartConfig = Object.fromEntries(
    groups.map((group) => [
      group.key,
      { label: group.label, color: groupColor(group), marker: 'bar' },
    ]),
  );
  const formatBarValue = (value: number) => (value >= labelMin ? formatBarPercent(value) : '');
  return (
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col gap-ak-16', className)}
    >
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        {groups.map((group) => (
          <LegendItem
            key={group.key}
            label={legendLabel(group, medianUnit)}
            markerClassName={vizTextClass(groupColor(group))}
          />
        ))}
      </div>
      <BarChart
        responsive
        width="100%"
        height={height}
        data={[...bins]}
        barGap={BAR_GAP}
        barSize={`${BAR_SHARE_OF_BIN / bins.length}%`}
        margin={PLOT_MARGIN}
      >
        <ChartYAxis max={top} ticks={ticksTo(top)} formatValue={formatPercent} />
        <XAxis
          dataKey="bin"
          height={X_AXIS_HEIGHT}
          axisLine={false}
          tickLine={false}
          tickSize={0}
          tickMargin={CHART_GEOMETRY.tickGap}
          interval={0}
          tick={<ChartAxisTick axis="x" />}
        />
        {groups.map((group) =>
          isLowSample(group.count) ? (
            <ChartBar
              key={group.key}
              dataKey={group.key}
              name={group.label}
              barType="low-sample"
              formatValue={formatBarValue}
            />
          ) : (
            <ChartBar
              key={group.key}
              dataKey={group.key}
              name={group.label}
              color={group.color}
              formatValue={formatBarValue}
            />
          ),
        )}
        <ChartTooltip cursor="band" formatValue={(value) => `${formatFixed(value, 1)}%`} />
      </BarChart>
    </ChartContainer>
  );
}

// ---------- 기간 비교: 히스토그램 두 줄 (Figma 1451:11623) ----------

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

interface PeriodGroupedHistogramProps {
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

interface PeriodValueLabelProps {
  period: 'A' | 'B';
  labelMin: number;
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
function PeriodValueLabel({ period, labelMin, x, y, width, value }: PeriodValueLabelProps) {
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
  const middle = Number(y) - CHART_GEOMETRY.barLabelGap - CHART_GEOMETRY.captionHalfLine;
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
export function PeriodGroupedHistogram({
  label,
  bins,
  rows,
  medianUnit = '초',
  max,
  labelMin = 3,
  className,
}: PeriodGroupedHistogramProps) {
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
                height={ROW_TEXT_GAP + ROW_PLOT_HEIGHT + (last ? BIN_AXIS_HEIGHT : 0)}
                data={data}
                barGap={PERIOD_BAR_GAP}
                barSize={barSize ?? `${(PERIOD_BAR_SHARE * 100) / bins.length}%`}
                margin={{ top: ROW_TEXT_GAP, right: SPACE['2'], bottom: 0, left: 0 }}
              >
                <ChartYAxis max={top} ticks={ticksTo(top)} formatValue={formatPercent} />
                <XAxis
                  dataKey="bin"
                  hide={!last}
                  height={BIN_AXIS_HEIGHT}
                  axisLine={false}
                  tickLine={false}
                  tickSize={0}
                  tickMargin={CHART_GEOMETRY.tickGap}
                  interval={0}
                  tick={<ChartAxisTick axis="x" />}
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
                    content={<PeriodValueLabel period="A" labelMin={labelMin} />}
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
                      content={<PeriodValueLabel period="B" labelMin={labelMin} />}
                    />
                  </Bar>
                )}
                <ChartTooltip
                  cursor={false}
                  besideBand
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
