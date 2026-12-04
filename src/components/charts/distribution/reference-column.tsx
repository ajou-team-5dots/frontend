'use client';

import { BarChart, XAxis } from 'recharts';

import { ChartBar } from '@/components/charts/parts/bar';
import {
  CHART_GEOMETRY,
  LOW_SAMPLE_MIN,
  formatCount,
  type ChartConfig,
} from '@/components/charts/parts/chart-config';
import { ChartContainer } from '@/components/charts/parts/chart-container';
import { ChartReferenceLine } from '@/components/charts/parts/reference-line';
import { ChartYAxis } from '@/components/charts/parts/y-axis';
import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';

import { ChartEmpty } from './chart-empty';
import { niceMax, ticksTo } from './scale';

/** One ordered group (level band, armor or weapon tier). */
export interface ReferenceColumnDatum {
  group: string;
  value: number;
  /** Distinct players, shown under the group name ("n명"). */
  players: number;
  /** Encounters behind the value. Under 30 draws the bar in viz/low-sample. */
  encounters: number;
}

interface ReferenceColumnProps {
  /** Accessible name of the chart (role="figure"), e.g. "처치 비율". */
  label: string;
  data: readonly ReferenceColumnDatum[];
  /** Legend name of the bars, e.g. "처치 비율". */
  seriesLabel: string;
  /** The monster's overall value as a dashed line, e.g. { value: 94.3, label: '전체 94.3%' }. */
  reference?: { value: number; label: string };
  /** Top of the value axis (ticks 0 · half · max). Default: a nice number above the largest. */
  max?: number;
  /**
   * Unit after each bar value: '%' → "93.7%", '회' → "6,124회", '초' → "2.1초", '' → "0.81".
   * A string, not a formatter, so a Server Component can pass it (no function props). Axis
   * ticks are plain numbers with thousands separators (0 · 50 · 100).
   */
  valueSuffix?: string;
  /** Hide the legend when a section shows one legend for a 2×2 small multiple. */
  showLegend?: boolean;
  /** Plot height, px (Figma Plot 220). */
  height?: number;
  className?: string;
}

const LINE_HEIGHT = TYPOGRAPHY.caption.lineHeight;
// Figma 326:1692 Plot 220: top grid (100) at y 8, baseline at y 180; group name 6 under the
// baseline and "n명" 16 under the name (two AK/Caption lines, 180 + 6 + 16 + 18 = 220).
const NAME_GAP = SPACE['6'];
const PLAYERS_OFFSET = 16;
const X_AXIS_HEIGHT = NAME_GAP + PLAYERS_OFFSET + LINE_HEIGHT;
const PLOT_TOP = SPACE['8'];
/** Figma bar width 48 (56% of an 85.7 group, document 03.3 "50–60%"), centered in the group. */
const BAR_SIZE = SPACE['48'];
// Figma leaves 60 right of the plot, and "전체 94.3%" spills 10 past the 700 frame (Figma 오타
// 판단): the label gets 6 + 64 so it stays inside.
const REFERENCE_MARGIN = CHART_GEOMETRY.referenceLabelGap + SPACE['64'];

interface GroupTickProps {
  playersByGroup: ReadonlyMap<string, number>;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
}

/**
 * Two-line x label: group name (viz/axis/label) over "n명" (text/secondary), AK/Caption, each
 * centered on its 18 line box like ChartAxisTick.
 */
function GroupTick({ playersByGroup, x, y, payload }: GroupTickProps) {
  if (x == null || y == null) return null;
  const group = String(payload?.value ?? '');
  const players = playersByGroup.get(group);
  const nameY = Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <g className="text-ak-caption">
      <text
        x={x}
        y={nameY}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-axis-label"
      >
        {group}
      </text>
      {players != null && (
        <text
          x={x}
          y={nameY + PLAYERS_OFFSET}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-text-secondary"
        >
          {formatCount(players)}명
        </text>
      )}
    </g>
  );
}

/**
 * Figma Chart / 분포와 비교 / 기준선 세로 막대 (326:1692): a value per ordered group on a 0-based
 * axis, the monster's overall value as a dashed reference line, and the players behind each group
 * under its name. Groups under 30 encounters are drawn in viz/low-sample (the legend says so).
 */
export function ReferenceColumn({
  label,
  data,
  seriesLabel,
  reference,
  max,
  valueSuffix = '',
  showLegend = true,
  height = 220,
  className,
}: ReferenceColumnProps) {
  if (data.length === 0) {
    return <ChartEmpty label={label} height={height} className={className} />;
  }
  const largest = Math.max(0, reference?.value ?? 0, ...data.map((datum) => datum.value));
  const top = max ?? niceMax(largest);
  const config: ChartConfig = {
    value: { label: seriesLabel, color: DATAVIZ.emphasis.value, marker: 'bar' },
  };
  const playersByGroup = new Map(data.map((datum) => [datum.group, datum.players]));
  return (
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col gap-ak-16', className)}
    >
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
          <LegendItem label={seriesLabel} markerClassName="text-ak-viz-emphasis-value" />
          <LegendItem
            label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
            markerClassName="text-ak-viz-low-sample"
          />
          {reference && <LegendItem label={reference.label} shape="dash" />}
        </div>
      )}
      <BarChart
        responsive
        width="100%"
        height={height}
        data={[...data]}
        barSize={BAR_SIZE}
        margin={{
          top: PLOT_TOP,
          right: reference ? REFERENCE_MARGIN : 0,
          bottom: 0,
          left: 0,
        }}
      >
        <ChartYAxis max={top} ticks={ticksTo(top)} />
        <XAxis
          dataKey="group"
          height={X_AXIS_HEIGHT}
          axisLine={false}
          tickLine={false}
          tickSize={0}
          tickMargin={NAME_GAP}
          interval={0}
          tick={<GroupTick playersByGroup={playersByGroup} />}
        />
        <ChartBar
          dataKey="value"
          name={seriesLabel}
          sampleKey="encounters"
          // Figma screen frames (315:626, 315:587) draw 0 and tiny values as a 1px bar.
          minPointSize={BORDER_WIDTH.thin}
          formatValue={(value) => `${formatCount(value)}${valueSuffix}`}
        />
        {reference && <ChartReferenceLine y={reference.value} label={reference.label} />}
      </BarChart>
    </ChartContainer>
  );
}
