'use client';

import { useState } from 'react';
import { Line, LineChart, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { SPACE, STROKE } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  DUNGEON_SERIES,
  NO_ANIMATION,
  formatCount,
  readNumber,
  vizTextClass,
} from '../parts/chart-config';
import { ChartAxisTick } from '../parts/chart-axis-tick';
import { ChartContainer } from '../parts/chart-container';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import type { ChartPatch } from './chart-patch';
import { axisTicks } from './chart-scale';
import { ChartScroll } from './chart-scroll';
import { markerDot } from './marker-dot';

export type DungeonKey = keyof typeof DUNGEON_SERIES;

const DUNGEON_KEYS = Object.keys(DUNGEON_SERIES) as DungeonKey[];

/** One date of a per-dungeon series. */
export interface DungeonTrendDatum {
  /** x label, MM/DD. */
  date: string;
  values: Partial<Record<DungeonKey, number>>;
  /** Encounters behind each value; under 30 draws a hollow marker. */
  samples?: Partial<Record<DungeonKey, number>>;
}

/**
 * Figma 326:842 Plot 230: baseline at 200, date labels 8 under it (208–228), 2 below them.
 * The labels are the svg's x axis (8 + 20 + 2), centered under the points.
 */
const PLOT_HEIGHT = 230;
const X_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + CHART_GEOMETRY.xAxisHeight + SPACE['2'];
/** Date spacing when the chart scrolls: Figma 326:842 spreads 7 dates over 620 (620 / 6). */
const DATE_PITCH = 620 / 6;

const sampleKey = (key: DungeonKey) => `${key}N`;

interface MultiLineChartProps {
  /** Accessible name of the chart (figure) and its scroll region, e.g. "던전별 전투 추이". */
  label: string;
  data: readonly DungeonTrendDatum[];
  /** Dungeons to draw, in the fixed legend order. Default all four. */
  series?: readonly DungeonKey[];
  /** Metric name for the tooltip title, e.g. "교전 수" → "11/12 · 교전 수". */
  metricLabel: string;
  /** Tooltip value text, e.g. (v) => `${formatCount(v)}회`. */
  formatValue?: (value: number) => string;
  /** Top of the value axis (4 equal steps). Default: rounded up from the data. */
  max?: number;
  patches?: readonly ChartPatch[];
  /** Value-axis title above the plot, "지표 (단위)", e.g. "교전 수 (회)" (Figma 1073:17556). */
  axisTitle?: string;
  /**
   * Legend item for the hollow points, last in the legend, e.g. "표본 부족(그날 교전 30회
   * 미만)" (Figma Legend Item rule). Omit for none.
   */
  lowSampleLabel?: string;
  /** Opens the tooltip on this date index at first (stories). */
  defaultTooltipIndex?: number;
  /** svg height (plot + date labels), to fit a card. Default Figma 230 (date labels included). */
  plotHeight?: number;
}

/**
 * Figma Chart / 추이 / 다중 선 그래프 (326:842): one line per dungeon (≤4) over days. Lines 2.5 in
 * viz/dungeon/*, every point a 12 legend marker (circle, square, diamond, triangle), hollow under
 * 30 encounters. Legend on top, then the axis title "지표 (단위)", value axis from 0 with 5
 * ticks, date labels centered under the points, optional dashed patch lines, hover guide and
 * tooltip with every dungeon (a missing value reads "–"; also read out through a live region).
 * The tooltip is pinned to the date's column (Figma Hover target · 11/23 1048:4673, Kind=Column
 * right): 8 right of the guide, its top at the top grid line; left of it at the card's right edge.
 * More than 7 dates scroll sideways; no dates shows the empty state.
 */
export function MultiLineChart({
  label,
  data,
  series = DUNGEON_KEYS,
  metricLabel,
  formatValue = formatCount,
  max,
  patches = [],
  axisTitle,
  lowSampleLabel,
  defaultTooltipIndex,
  plotHeight = PLOT_HEIGHT,
}: MultiLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const rows = data.map((datum) => ({
    date: datum.date,
    ...datum.values,
    ...Object.fromEntries(
      Object.entries(datum.samples ?? {}).map(([key, n]) => [sampleKey(key as DungeonKey), n]),
    ),
  }));
  const dataMax = Math.max(0, ...data.flatMap((datum) => Object.values(datum.values)));
  const ticks = axisTicks(max, dataMax, 4);
  const top = patches.some((patch) => patch.label)
    ? CHART_GEOMETRY.patchMarginTop
    : CHART_GEOMETRY.margin.top;
  const height = plotHeight + top - CHART_GEOMETRY.margin.top;
  const describe = (date: unknown, points: readonly unknown[]) =>
    [
      `${String(date)} · ${metricLabel}`,
      ...series.flatMap((key) => {
        const value = readNumber(points[0], key);
        return [`${DUNGEON_SERIES[key].label} ${value == null ? MISSING : formatValue(value)}`];
      }),
    ].join(', ');
  return (
    <ChartContainer config={DUNGEON_SERIES} label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        {series.map((key) => (
          <LegendItem
            key={key}
            label={DUNGEON_SERIES[key].label}
            shape={DUNGEON_SERIES[key].marker}
            markerClassName={vizTextClass(DUNGEON_SERIES[key].color)}
          />
        ))}
        {lowSampleLabel && (
          <LegendItem
            label={lowSampleLabel}
            shape="circle"
            fill="hollow"
            markerClassName="text-ak-viz-axis-label"
          />
        )}
      </div>
      {axisTitle && <p className="text-ak-body-s text-ak-viz-axis-label">{axisTitle}</p>}
      {rows.length === 0 ? (
        <EmptyState height={plotHeight} />
      ) : (
        <ChartScroll
          count={rows.length}
          pitch={DATE_PITCH}
          scale="point"
          inset={CHART_GEOMETRY.pointInset}
          label={label}
        >
          {(width) => (
            <LineChart
              responsive={width === '100%'}
              width={width}
              height={height}
              data={rows}
              margin={{ ...CHART_GEOMETRY.margin, top, bottom: 0 }}
            >
              <ChartYAxis tickCount={5} ticks={ticks} />
              <XAxis
                dataKey="date"
                height={X_AXIS_HEIGHT}
                padding={{ left: CHART_GEOMETRY.pointInset, right: CHART_GEOMETRY.pointInset }}
                axisLine={false}
                tickLine={false}
                tickSize={0}
                tickMargin={CHART_GEOMETRY.tickGap}
                interval={0}
                tick={<ChartAxisTick axis="x" />}
              />
              {patches.map((patch) => (
                <ChartPatchLine key={patch.date} x={patch.date} label={patch.label} />
              ))}
              {series.map((key) => (
                <Line
                  key={key}
                  dataKey={key}
                  name={DUNGEON_SERIES[key].label}
                  stroke={DUNGEON_SERIES[key].color}
                  strokeWidth={STROKE.chartLine}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dot={markerDot({
                    shape: DUNGEON_SERIES[key].marker,
                    sampleKey: sampleKey(key),
                  })}
                  // Every point already shows its legend marker; no extra hover dot.
                  activeDot={false}
                  {...NO_ANIMATION}
                />
              ))}
              <ChartTooltip
                anchorTo="column"
                defaultIndex={defaultTooltipIndex}
                formatTitle={(date) => `${String(date)} · ${metricLabel}`}
                formatValue={(value) => formatValue(value)}
              />
              <ChartAnnouncer describe={describe} onAnnounce={setAnnouncement} />
            </LineChart>
          )}
        </ChartScroll>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
