'use client';

import { useState } from 'react';
import { Line, LineChart, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { SPACE, STROKE } from '@/styles/tokens';

import {
  CHART_GEOMETRY,
  DUNGEON_SERIES,
  NO_ANIMATION,
  formatCount,
  readNumber,
  vizTextClass,
} from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip } from '../parts/tooltip';
import { ChartXAxisLabels } from '../parts/x-axis-labels';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { ChartEmpty } from './chart-empty';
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

/** Figma 326:842 Plot 230 = svg (plot inset 4 + plot + 4) + 4 + x label row 20. */
const PLOT_HEIGHT = 230;
const SVG_HEIGHT = PLOT_HEIGHT - SPACE['4'] - CHART_GEOMETRY.xAxisHeight;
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
  /** Opens the tooltip on this date index at first (stories). */
  defaultTooltipIndex?: number;
}

/**
 * Figma Chart / 추이 / 다중 선 그래프 (326:842): one line per dungeon (≤4) over days. Lines 2.5 in
 * viz/dungeon/*, every point a 12 legend marker (circle, square, diamond, triangle), hollow under
 * 30 encounters. Legend on top, value axis from 0 with 5 ticks, x labels in the parts' HTML row,
 * optional dashed patch lines, hover tooltip with every dungeon (also read out through a live
 * region). More than 7 dates scroll sideways; no dates shows the empty state.
 */
export function MultiLineChart({
  label,
  data,
  series = DUNGEON_KEYS,
  metricLabel,
  formatValue = formatCount,
  max,
  patches = [],
  defaultTooltipIndex,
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
  const height = SVG_HEIGHT + top - CHART_GEOMETRY.margin.top;
  const describe = (date: unknown, points: readonly unknown[]) =>
    [
      `${String(date)} · ${metricLabel}`,
      ...series.flatMap((key) => {
        const value = readNumber(points[0], key);
        return value == null ? [] : [`${DUNGEON_SERIES[key].label} ${formatValue(value)}`];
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
      </div>
      {rows.length === 0 ? (
        <ChartEmpty height={PLOT_HEIGHT} />
      ) : (
        <ChartScroll count={rows.length} pitch={DATE_PITCH} scale="point" label={label}>
          {(width) => (
            <>
              <LineChart
                responsive={width === '100%'}
                width={width}
                height={height}
                data={rows}
                margin={{ ...CHART_GEOMETRY.margin, top }}
              >
                <ChartYAxis tickCount={5} ticks={ticks} />
                <XAxis dataKey="date" hide />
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
                  defaultIndex={defaultTooltipIndex}
                  formatTitle={(date) => `${String(date)} · ${metricLabel}`}
                  formatValue={(value) => formatValue(value)}
                />
                <ChartAnnouncer describe={describe} onAnnounce={setAnnouncement} />
              </LineChart>
              {/* 4 under the plot inset (4) = 8 below the baseline, inset by the y label column. */}
              <ChartXAxisLabels
                labels={rows.map((row) => row.date)}
                className="mt-ak-4 pl-(--ak-chart-y-label-width,var(--ak-space-48))"
              />
            </>
          )}
        </ChartScroll>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
