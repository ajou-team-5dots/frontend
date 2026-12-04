'use client';

import { BarChart, XAxis } from 'recharts';

import { ChartBar } from '@/components/charts/parts/bar';
import { ChartAxisTick } from '@/components/charts/parts/chart-axis-tick';
import {
  CHART_GEOMETRY,
  formatCount,
  isLowSample,
  vizTextClass,
  type ChartConfig,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { ChartContainer } from '@/components/charts/parts/chart-container';
import { ChartTooltip } from '@/components/charts/parts/tooltip';
import { ChartYAxis } from '@/components/charts/parts/y-axis';
import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { DATAVIZ, SPACE } from '@/styles/tokens';

import { ChartEmpty } from './chart-empty';
import { formatPercent, niceMax, ticksTo } from './scale';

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
  share: number;
  /** Median of the binned measure, shown in the legend. */
  median: number;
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
  /** Top of the % axis (ticks 0 · half · max). Default: a nice number above the largest bar. */
  max?: number;
  /** Value labels only on bars at or above this % (component 326:1585 shows ≥ 3%). */
  labelMin?: number;
  /** Plot height, px (Figma Plot 230). */
  height?: number;
  className?: string;
}

// Figma 326:1585 Plot 230: top grid (80%) at y 6, baseline at y 190, x labels 8 under it, bar
// area ends 8 from the right. x label row = tickGap 8 + X Axis Labels frame 20.
const X_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight;
const PLOT_MARGIN = { top: SPACE['6'], right: SPACE['8'], bottom: SPACE['12'], left: 0 };
// Bars 26.08 wide at 700 with 4 between. Figma's 26.08 is 32% of its 81.5 bin (40 y column);
// with the 48 y column the bin is 80.5, so the bar is 32.4% of it (Figma 오타 판단). recharts
// rounds a size it derives from barCategoryGap, so the size is a % of the plot width instead.
const BAR_GAP = SPACE['4'];
const BAR_SHARE_OF_BIN = 32.4;

function legendLabel(group: HistogramGroup, unit: string): string {
  return `${group.label} ${formatCount(group.count)}회 · ${formatPercent(group.share)} · 중앙 ${group.median}${unit}`;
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
    return <ChartEmpty label={label} height={height} className={className} />;
  }
  const largest = Math.max(
    0,
    ...bins.flatMap((bin) => groups.map((group) => Number(bin[group.key]) || 0)),
  );
  const top = max ?? niceMax(largest);
  const config: ChartConfig = Object.fromEntries(
    groups.map((group) => [
      group.key,
      { label: group.label, color: groupColor(group), marker: 'bar' },
    ]),
  );
  const formatBarValue = (value: number) => (value >= labelMin ? formatPercent(value) : '');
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
        {/* Figma draws no 0 label on the % axis, only the baseline. */}
        <ChartYAxis
          max={top}
          ticks={ticksTo(top)}
          formatValue={(value) => (value === 0 ? '' : formatPercent(value))}
        />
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
        <ChartTooltip cursor="band" formatValue={(value) => formatPercent(value)} />
      </BarChart>
    </ChartContainer>
  );
}
