'use client';

import { useState } from 'react';
import { Bar, ComposedChart, Line, Rectangle, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { DATAVIZ } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  formatCount,
  readNumber,
  sequentialColors,
  vizTextClass,
  type ChartConfig,
  type ChartSeries,
} from '../parts/chart-config';
import { ChartAxisTick } from '../parts/chart-axis-tick';
import { ChartContainer } from '../parts/chart-container';
import { ChartTooltip } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from '../trend/chart-announcer';
import { axisTicks } from '../trend/chart-scale';
import { ChartPlotWidth, bandBarSize } from '../trend/chart-band';
import { ChartScroll } from '../trend/chart-scroll';
import {
  GATHER_STACK,
  KILL_STACK,
  type ColumnStack,
  type GroupedStackDatum,
} from './grouped-stacked-column-stacks';

/** Figma Plot 230, the x label row (8 + 20) inside the svg (columns are band-centered). */
const PLOT_HEIGHT = 230;
/** Pair gap 6 (Figma 03.3 "쌍 막대 사이 6"). */
const BAR_GAP = 6;
/** Each column 28% of the date width (Figma 326:1165: 25.76 of ≈92), pair 6 apart. */
const BAR_SHARE = 0.28;
/**
 * Before the plot is measured: (100% − 2 × 18.8%) / 2 − 3 ≈ 28% at 700 wide, rounded to whole
 * pixels by recharts.
 */
const BAR_CATEGORY_GAP = '18.8%';
/** Date spacing when the chart scrolls (Figma ≈92 at 700 wide). */
const DATE_PITCH = 92;

const binKey = (stack: ColumnStack, i: number) => `${stack.key}${i}`;
const totalKey = (stack: ColumnStack) => `${stack.key}Total`;

interface SegmentShapeProps {
  stack: ColumnStack;
  index: number;
  // Filled in by recharts when it clones the shape element.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  payload?: unknown;
}

/**
 * One segment; only the top non-empty segment of a column gets the radius/xs top corners.
 * parts ChartBar squares every stacked segment and leaves the top rounding to the chart.
 */
function SegmentShape({
  stack,
  index,
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
  payload,
}: SegmentShapeProps) {
  const topIndex = stack.bins.reduce(
    (top, _bin, i) => ((readNumber(payload, binKey(stack, i)) ?? 0) > 0 ? i : top),
    -1,
  );
  const r = index === topIndex ? CHART_GEOMETRY.barRadius : 0;
  return <Rectangle x={x} y={y} width={width} height={height} radius={[r, r, 0, 0]} fill={fill} />;
}

interface GroupedStackedColumnChartProps {
  /** Accessible name of the chart, e.g. "처치 · 채집 진행 현황". */
  label: string;
  data: readonly GroupedStackDatum[];
  /** Columns left to right within a date. Default kill (seq-teal) then gather (seq-gold). */
  stacks?: readonly ColumnStack[];
  /** Value-axis title above the plot. */
  axisTitle?: string;
  /**
   * 'inline' (Figma component 326:1165): the two legend groups on one line, 32 apart. 'titled'
   * (dashboard card 1043:14755): one group per line, 8 apart, each led by its stack's
   * legendTitle (AK/Label/S-Strong text/secondary, 140 wide).
   */
  legend?: 'inline' | 'titled';
  /** svg height (plot + date labels). Default Figma 230; the dashboard card uses 202. */
  plotHeight?: number;
  /** Clicking a date opens its per-bin counts (Figma: 막대를 누르면 분류별 횟수 대화상자). */
  onSelectDate?: (date: string) => void;
  /** Top of the value axis (3 ticks). Default: rounded up from the column totals. */
  max?: number;
  formatValue?: (value: number) => string;
  defaultTooltipIndex?: number;
  /**
   * 'bins' (default, component 326:1165): every bin and each column's total, by the pointer.
   * 'totals' (dashboard card, Figma Hover · 11/23 1045:15933): "11/23 처치 · 채집" with the two
   * column totals only, pinned to the date's column (Hover Target Kind=Column right, left at the
   * card's right edge; no guide).
   */
  tooltip?: 'bins' | 'totals';
}

/**
 * Figma Chart / 구성 / 묶은 누적 세로 막대 (326:1165): per date, two stacked columns side by side
 * (6 apart): kill stages in seq-teal 1–6 and gathering rarity in seq-gold 1–4, lightest at the
 * bottom, no gaps between segments, radius/xs on top. Grouped legend (32 between groups), axis
 * title above the plot, 0-based axis with 3 ticks, dates centered under each pair. Hover shows
 * every bin and each column's total (invisible carrier lines, so the parts tooltip lists them
 * after their bins); a click can open the date's counts. More than 7 dates scroll sideways.
 */
export function GroupedStackedColumnChart({
  label,
  data,
  stacks = [KILL_STACK, GATHER_STACK],
  axisTitle = '횟수 (회)',
  legend = 'inline',
  plotHeight = PLOT_HEIGHT,
  onSelectDate,
  max,
  formatValue = (value) => `${formatCount(value)}회`,
  defaultTooltipIndex,
  tooltip = 'bins',
}: GroupedStackedColumnChartProps) {
  const totalsOnly = tooltip === 'totals';
  const [announcement, setAnnouncement] = useState('');
  const [plotWidth, setPlotWidth] = useState<number>();
  const seriesByStack = stacks.map((stack) => {
    const colors = sequentialColors(stack.scale, stack.bins.length);
    return stack.bins.map((bin, i): [string, ChartSeries] => [
      binKey(stack, i),
      { label: bin, color: colors[i], marker: 'bar' },
    ]);
  });
  const config: ChartConfig = Object.fromEntries([
    ...seriesByStack.flat(),
    ...stacks.map((stack): [string, ChartSeries] => [
      totalKey(stack),
      totalsOnly && stack.total
        ? { label: stack.total.label, color: stack.total.color, marker: 'bar' }
        : { label: `${stack.label} 합계`, color: DATAVIZ.axis.label, marker: 'dash' },
    ]),
  ]);
  const rows = data.map((datum) => {
    // Only as many counts as the stack has bins, as the bars and the read-out sentence take.
    const values = (stack: ColumnStack) =>
      (datum.values[stack.key] ?? []).slice(0, stack.bins.length);
    return {
      date: datum.date,
      ...Object.fromEntries(
        stacks.flatMap((stack) => [
          ...stack.bins.map((_bin, i) => [binKey(stack, i), values(stack)[i] ?? 0]),
          [totalKey(stack), values(stack).reduce((sum, value) => sum + value, 0)],
        ]),
      ),
    };
  });
  const totals = data.flatMap((datum) =>
    stacks.map((stack) =>
      (datum.values[stack.key] ?? [])
        .slice(0, stack.bins.length)
        .reduce((sum, value) => sum + value, 0),
    ),
  );
  const ticks = axisTicks(max, Math.max(0, ...totals), 2);
  const describe = (date: unknown, points: readonly unknown[]) =>
    [
      String(date),
      ...stacks.map((stack) => {
        const total = stack.bins.reduce(
          (sum, _bin, i) => sum + (readNumber(points[0], binKey(stack, i)) ?? 0),
          0,
        );
        return `${stack.label} 합계 ${formatValue(total)}`;
      }),
    ].join(', ');
  return (
    <ChartContainer config={config} label={label} className="flex flex-col gap-ak-16">
      <div
        className={cn(
          'flex gap-y-ak-8',
          legend === 'titled' ? 'flex-col' : 'flex-wrap gap-x-ak-32',
        )}
      >
        {seriesByStack.map((series, i) => (
          <div key={series[0]?.[0]} className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
            {legend === 'titled' && stacks[i].legendTitle && (
              // Figma 1043:15010: 140 wide (no token), so the two groups' items line up.
              <span className="w-35 text-ak-label-s-strong text-ak-text-secondary">
                {stacks[i].legendTitle}
              </span>
            )}
            {series.map(([key, item]) => (
              <LegendItem
                key={key}
                label={item.label}
                shape="bar"
                markerClassName={vizTextClass(item.color)}
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-ak-body-s text-ak-viz-axis-label">{axisTitle}</p>
      {rows.length === 0 ? (
        <EmptyState height={plotHeight} />
      ) : (
        <ChartScroll count={rows.length} pitch={DATE_PITCH} label={label}>
          {(width) => (
            <ComposedChart
              responsive={width === '100%'}
              width={width}
              height={plotHeight}
              data={rows}
              onClick={(state) => {
                const index = Number(state?.activeIndex);
                const date = state?.activeLabel ?? rows[index]?.date;
                if (onSelectDate && date != null) onSelectDate(String(date));
              }}
              className={cn(onSelectDate && 'cursor-pointer')}
              barGap={BAR_GAP}
              barSize={bandBarSize(plotWidth, rows.length, BAR_SHARE)}
              barCategoryGap={BAR_CATEGORY_GAP}
              margin={CHART_GEOMETRY.margin}
            >
              <ChartYAxis tickCount={3} ticks={ticks} />
              {/* Columns are band-centered, so this axis centers each date under its pair. */}
              <XAxis
                dataKey="date"
                height={CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight}
                axisLine={false}
                tickLine={false}
                tickSize={0}
                tickMargin={CHART_GEOMETRY.tickGap}
                interval={0}
                tick={<ChartAxisTick axis="x" />}
              />
              {stacks.map((stack) => [
                ...stack.bins.map((_bin, i) => (
                  <Bar
                    key={binKey(stack, i)}
                    dataKey={binKey(stack, i)}
                    stackId={stack.key}
                    fill={config[binKey(stack, i)].color}
                    shape={<SegmentShape stack={stack} index={i} />}
                    // The card's tooltip lists the totals only.
                    tooltipType={totalsOnly ? 'none' : undefined}
                    {...NO_ANIMATION}
                  />
                )),
                // Invisible carrier: puts "처치 합계" in the tooltip right after its bins.
                <Line
                  key={totalKey(stack)}
                  dataKey={totalKey(stack)}
                  stroke="none"
                  dot={false}
                  activeDot={false}
                  {...NO_ANIMATION}
                />,
              ])}
              {/* Bar chart: no guide (Figma Hover Target Show guide off). */}
              <ChartTooltip
                cursor={false}
                anchorTo={totalsOnly ? 'column' : 'pointer'}
                defaultIndex={defaultTooltipIndex}
                formatTitle={(date) =>
                  totalsOnly
                    ? `${String(date)} ${stacks.map((stack) => stack.label).join(' · ')}`
                    : String(date)
                }
                formatValue={(value) => formatValue(value)}
              />
              <ChartPlotWidth onChange={setPlotWidth} />
              <ChartAnnouncer describe={describe} onAnnounce={setAnnouncement} />
            </ComposedChart>
          )}
        </ChartScroll>
      )}
      {onSelectDate && rows.length > 0 && (
        // Keyboard and screen-reader way to the per-bin counts: the bars only take a click.
        <ul aria-label={`${label} 날짜별 상세`} className="sr-only">
          {rows.map((row) => (
            <li key={row.date}>
              <button type="button" onClick={() => onSelectDate(row.date)}>
                {`${row.date} ${stacks.map((stack) => stack.label).join(' · ')} 횟수`}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
