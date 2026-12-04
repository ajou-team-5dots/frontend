'use client';

import { useState } from 'react';
import { Line, LineChart, ReferenceArea, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { DATAVIZ, SPACE, STROKE } from '@/styles/tokens';

import { CHART_GEOMETRY, NO_ANIMATION, formatCount, readNumber } from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { chartActiveDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip } from '../parts/tooltip';
import { ChartXAxisLabels } from '../parts/x-axis-labels';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { ChartEmpty } from './chart-empty';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks } from './chart-scale';

/** One small multiple: a metric over the shared dates. */
export interface SmallMultiplePanel {
  key: string;
  /** "지표 · 단위", e.g. "교전 수 · 회" (Figma puts the unit in the title, no axis title). */
  title: string;
  /** One value per date (same order as `dates`); null leaves a gap. */
  values: readonly (number | null)[];
  /** Top of this panel's own value axis (3 ticks). Default: rounded up from the values. */
  max?: number;
  /** Tick and tooltip text. Default thousands separators. */
  formatValue?: (value: number) => string;
}

/** Figma 326:984 Plot 150 = svg + 4 + x label row 20. */
const PLOT_HEIGHT = 150;
const SVG_HEIGHT = PLOT_HEIGHT - SPACE['4'] - CHART_GEOMETRY.xAxisHeight;

interface SmallMultiplesChartProps {
  /** Accessible name of the whole figure, e.g. "던전의 최근 변화". */
  label: string;
  /** Shared x (MM/DD). Only the first and last are labeled. */
  dates: readonly string[];
  panels: readonly SmallMultiplePanel[];
  /** Patch lines, at the same x in every panel. */
  patches?: readonly ChartPatch[];
  /** The card's patch checkbox: false hides the lines and their legend item. */
  showPatches?: boolean;
  /** Queried days inside a padded 7-day range, as a viz/emphasis/band band. */
  highlight?: ChartDateRange;
}

/**
 * Figma Chart / 추이 / 작은 배수 선 그래프 (326:984): 2–4 metrics side by side over the same days.
 * Each panel: "지표 · 단위" title (AK/Label/S-Strong), its own 0-based axis with 3 ticks, one
 * 1.5 line in viz/emphasis/value, first/last date labels. Patch lines sit at the same dates in
 * every panel and can be hidden; an optional band marks the queried days.
 */
export function SmallMultiplesChart({
  label,
  dates,
  panels,
  patches = [],
  showPatches = true,
  highlight,
}: SmallMultiplesChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const shownPatches = showPatches ? patches : [];
  const edgeLabels = dates.length > 1 ? [dates[0], dates[dates.length - 1]] : [...dates];
  return (
    <div role="figure" aria-label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="일별 값" shape="line" markerClassName="text-ak-viz-emphasis-value" />
        {shownPatches.length > 0 && (
          <LegendItem label="패치" shape="dash" markerClassName="text-ak-viz-annotation-patch" />
        )}
      </div>
      {dates.length === 0 ? (
        <ChartEmpty height={PLOT_HEIGHT} />
      ) : (
        <div className="flex gap-ak-16">
          {panels.map((panel) => {
            const format = panel.formatValue ?? formatCount;
            const dataMax = Math.max(0, ...panel.values.map((value) => value ?? 0));
            const ticks = axisTicks(panel.max, dataMax, 2);
            const rows = dates.map((date, i) => ({ date, value: panel.values[i] }));
            return (
              <div key={panel.key} className="flex min-w-0 flex-1 flex-col gap-ak-6">
                <p className="text-ak-label-s-strong text-ak-text-primary">{panel.title}</p>
                <ChartContainer
                  label={panel.title}
                  config={{
                    value: { label: panel.title, color: DATAVIZ.emphasis.value, marker: 'line' },
                  }}
                >
                  <LineChart
                    responsive
                    width="100%"
                    height={SVG_HEIGHT}
                    data={rows}
                    margin={CHART_GEOMETRY.margin}
                  >
                    <ChartYAxis tickCount={3} ticks={ticks} formatValue={format} />
                    <XAxis dataKey="date" hide />
                    {highlight && (
                      <ReferenceArea
                        x1={highlight.from}
                        x2={highlight.to}
                        fill={DATAVIZ.emphasis.band}
                        fillOpacity={1}
                        stroke="none"
                      />
                    )}
                    {shownPatches.map((patch) => (
                      <ChartPatchLine key={patch.date} x={patch.date} />
                    ))}
                    <Line
                      dataKey="value"
                      stroke={DATAVIZ.emphasis.value}
                      // Figma 1.5 (unbound); stroke/chart-reference has the same value.
                      strokeWidth={STROKE.chartReference}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      dot={false}
                      activeDot={chartActiveDot()}
                      {...NO_ANIMATION}
                    />
                    <ChartTooltip
                      formatTitle={(date) => String(date)}
                      formatValue={(value) => format(value)}
                    />
                    <ChartAnnouncer
                      describe={(date, points) => {
                        const value = readNumber(points[0], 'value');
                        const text = value == null ? '값 없음' : format(value);
                        return `${String(date)} · ${panel.title} ${text}`;
                      }}
                      onAnnounce={setAnnouncement}
                    />
                  </LineChart>
                  <ChartXAxisLabels
                    labels={edgeLabels}
                    className="mt-ak-4 pl-(--ak-chart-y-label-width,var(--ak-space-48))"
                  />
                </ChartContainer>
              </div>
            );
          })}
        </div>
      )}
      <ChartLiveRegion text={announcement} />
    </div>
  );
}
