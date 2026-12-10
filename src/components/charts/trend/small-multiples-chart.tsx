'use client';

import { useState } from 'react';
import { Line, LineChart, ReferenceArea, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { DATAVIZ, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { CHART_GEOMETRY, NO_ANIMATION, formatCount, readNumber } from '../parts/chart-config';
import { ChartAxisTick } from '../parts/chart-axis-tick';
import { ChartContainer } from '../parts/chart-container';
import { chartActiveDot, chartDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks, labelDates } from './chart-scale';

/** One small multiple: a metric over the shared dates. */
export interface SmallMultiplePanel {
  key: string;
  /** "지표 · 단위", e.g. "교전 수 · 회" (Figma puts the unit in the title, no axis title). */
  title: string;
  /**
   * Line under the title, e.g. "날마다 던전 교전 · 7일" (AK/Body/S text/secondary; 던전 상세 309:101
   * Chart header, not in the 326:984 component). Omit for none.
   */
  subtitle?: string;
  /** One value per date (same order as `dates`); null leaves a gap. */
  values: readonly (number | null)[];
  /** Top of this panel's own value axis (3 ticks). Default: rounded up from the values. */
  max?: number;
  /** Tick and tooltip text. Default thousands separators. */
  formatValue?: (value: number) => string;
  /**
   * Sample behind each date's value (same order as `dates`), only for a rate panel such as
   * 사망률 (encounters that day): under 30 draws the point hollow (Marker Fill=Hollow). Count
   * panels leave it out and keep filled points (analysis dungeon.js: low only on the rate).
   */
  samples?: readonly (number | null)[];
}

/**
 * Figma 326:984 Plot 150: top grid at 4, baseline at 126, date labels (AK/Caption, 18) 6 under
 * it (132–150). The labels are the svg's x axis, centered under the points.
 */
const PLOT_HEIGHT = 150;
const X_LABEL_GAP = SPACE['6'];
const X_AXIS_HEIGHT = X_LABEL_GAP + TYPOGRAPHY.caption.lineHeight;
/** Figma labels every other day of the 7 (11/23 · 25 · 27 · 29): about 4 labels a panel. */
const X_LABELS = 4;

interface SmallMultiplesChartProps {
  /** Accessible name of the whole figure, e.g. "던전의 최근 변화". */
  label: string;
  /** Shared x (MM/DD): the query period, 7 days in Figma. About every other date is labeled. */
  dates: readonly string[];
  panels: readonly SmallMultiplePanel[];
  /** Legend item for the hollow points, e.g. "표본 부족(그날 교전 30회 미만)". Omit for none. */
  lowSampleLabel?: string;
  /** Patch lines, at the same x in every panel. */
  patches?: readonly ChartPatch[];
  /** The card's patch checkbox: false hides the lines and their legend item. */
  showPatches?: boolean;
  /** Queried days inside a padded 7-day range, as a viz/emphasis/band band. */
  highlight?: ChartDateRange;
}

/**
 * Figma Chart / 추이 / 작은 배수 선 그래프 (326:984): 2–4 metrics side by side over the query's 7
 * days. Each panel: "지표 · 단위" title (AK/Label/S-Strong), its own 0-based axis with 3 ticks, one
 * 1.5 line in viz/emphasis/value with a filled point each day (hollow on a rate panel under 30
 * encounters; none and a break on days without encounters), every other date labeled under its
 * point. Legend
 * "일별 값" (+ "패치" when patch lines show, at the same dates in every panel); an optional band
 * marks the queried days.
 */
export function SmallMultiplesChart({
  label,
  dates,
  panels,
  lowSampleLabel,
  patches = [],
  showPatches = true,
  highlight,
}: SmallMultiplesChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const shownPatches = showPatches ? patches : [];
  const ticks = labelDates(dates, X_LABELS);
  return (
    <div role="figure" aria-label={label} className="flex flex-col gap-ak-16">
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="일별 값" shape="line" markerClassName="text-ak-viz-emphasis-value" />
        {shownPatches.length > 0 && (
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
      {dates.length === 0 ? (
        <EmptyState height={PLOT_HEIGHT} />
      ) : (
        <div className="flex gap-ak-16">
          {panels.map((panel) => {
            const format = panel.formatValue ?? formatCount;
            const dataMax = Math.max(0, ...panel.values.map((value) => value ?? 0));
            const valueTicks = axisTicks(panel.max, dataMax, 2);
            const rows = dates.map((date, i) => ({
              date,
              value: panel.values[i],
              n: panel.samples?.[i] ?? undefined,
            }));
            return (
              <div key={panel.key} className="flex min-w-0 flex-1 flex-col gap-ak-6">
                {panel.subtitle ? (
                  <div className="flex flex-col gap-ak-2">
                    <p className="text-ak-label-s-strong text-ak-text-primary">{panel.title}</p>
                    <p className="text-ak-body-s text-ak-text-secondary">{panel.subtitle}</p>
                  </div>
                ) : (
                  <p className="text-ak-label-s-strong text-ak-text-primary">{panel.title}</p>
                )}
                <ChartContainer
                  label={panel.title}
                  config={{
                    value: { label: panel.title, color: DATAVIZ.emphasis.value, marker: 'line' },
                  }}
                >
                  <LineChart
                    responsive
                    width="100%"
                    height={PLOT_HEIGHT}
                    data={rows}
                    margin={{ ...CHART_GEOMETRY.margin, bottom: 0 }}
                  >
                    <ChartYAxis tickCount={3} ticks={valueTicks} formatValue={format} />
                    <XAxis
                      dataKey="date"
                      ticks={ticks}
                      height={X_AXIS_HEIGHT}
                      padding={{
                        left: CHART_GEOMETRY.smallMultiplePointInset,
                        right: CHART_GEOMETRY.smallMultiplePointInset,
                      }}
                      axisLine={false}
                      tickLine={false}
                      tickSize={0}
                      tickMargin={X_LABEL_GAP}
                      interval={0}
                      tick={<ChartAxisTick axis="x" />}
                    />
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
                      dot={chartDot({ sampleKey: 'n' })}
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
                        const text = value == null ? MISSING : format(value);
                        return `${String(date)} · ${panel.title} ${text}`;
                      }}
                      onAnnounce={setAnnouncement}
                    />
                  </LineChart>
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
