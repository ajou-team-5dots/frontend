'use client';

import { useState } from 'react';
import { Line, LineChart, ReferenceArea, XAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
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

/**
 * layout="detail" (던전 상세 309:140, the section's charts 310:358 · 310:379 · 310:400): Plot 170
 * with the top grid at 8, baseline at 140 and every date labeled 8 under it (148–168), 5 value
 * ticks; each panel has a Chart header (AK/Title/Nav + AK/Body/S) 12 above its plot; panels 24
 * apart, 20 under the legend.
 */
const DETAIL = {
  plotHeight: 170,
  top: SPACE['8'],
  xAxisHeight: 170 - 140,
  xLabelGap: SPACE['8'],
  xLabels: 7,
  tickSegments: 4,
} as const;

export type SmallMultiplesLayout = 'compact' | 'detail';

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
  /** Queried days inside a padded 7-day range, as a viz/emphasis/selection band. */
  highlight?: ChartDateRange;
  /**
   * 'compact' (default) = the 326:984 component. 'detail' = the 던전 상세 section frame (309:140):
   * panel Chart headers, Plot 170, 5 ticks, every date labeled, a circle legend marker.
   */
  layout?: SmallMultiplesLayout;
}

/**
 * Figma Chart / 추이 / 작은 배수 선 그래프 (326:984): 2–4 metrics side by side over the query's 7
 * days. Each panel: "지표 · 단위" title (AK/Label/S-Strong), its own 0-based axis with 3 ticks, one
 * 1.5 line in viz/period/current with a filled point each day (hollow on a rate panel under 30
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
  layout = 'compact',
}: SmallMultiplesChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const detail = layout === 'detail';
  const shownPatches = showPatches ? patches : [];
  const ticks = labelDates(dates, detail ? DETAIL.xLabels : X_LABELS);
  const plotHeight = detail ? DETAIL.plotHeight : PLOT_HEIGHT;
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex flex-col', detail ? 'gap-ak-20' : 'gap-ak-16')}
    >
      <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
        <LegendItem
          label="일별 값"
          shape={detail ? 'circle' : 'line'}
          markerClassName="text-ak-viz-period-current"
        />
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
        <EmptyState height={plotHeight} />
      ) : (
        <div className={cn('flex', detail ? 'gap-ak-24' : 'gap-ak-16')}>
          {panels.map((panel) => {
            const format = panel.formatValue ?? formatCount;
            const dataMax = Math.max(0, ...panel.values.map((value) => value ?? 0));
            const valueTicks = axisTicks(panel.max, dataMax, detail ? DETAIL.tickSegments : 2);
            const rows = dates.map((date, i) => ({
              date,
              value: panel.values[i],
              n: panel.samples?.[i] ?? undefined,
            }));
            return (
              <div
                key={panel.key}
                className={cn('flex min-w-0 flex-1 flex-col', detail ? 'gap-ak-12' : 'gap-ak-6')}
              >
                {detail ? (
                  <div className="flex flex-col gap-ak-2">
                    <p className="text-ak-title-nav text-ak-text-primary">{panel.title}</p>
                    {panel.subtitle ? (
                      <p className="text-ak-body-s text-ak-text-secondary">{panel.subtitle}</p>
                    ) : null}
                  </div>
                ) : null}
                {!detail && panel.subtitle ? (
                  <div className="flex flex-col gap-ak-2">
                    <p className="text-ak-label-s-strong text-ak-text-primary">{panel.title}</p>
                    <p className="text-ak-body-s text-ak-text-secondary">{panel.subtitle}</p>
                  </div>
                ) : null}
                {!detail && !panel.subtitle ? (
                  <p className="text-ak-label-s-strong text-ak-text-primary">{panel.title}</p>
                ) : null}
                <ChartContainer
                  label={panel.title}
                  config={{
                    value: { label: panel.title, color: DATAVIZ.period.current, marker: 'line' },
                  }}
                >
                  <LineChart
                    responsive
                    width="100%"
                    height={plotHeight}
                    data={rows}
                    margin={{
                      ...CHART_GEOMETRY.margin,
                      top: detail ? DETAIL.top : CHART_GEOMETRY.margin.top,
                      bottom: 0,
                    }}
                  >
                    <ChartYAxis
                      tickCount={valueTicks.length}
                      ticks={valueTicks}
                      formatValue={format}
                    />
                    <XAxis
                      dataKey="date"
                      ticks={ticks}
                      height={detail ? DETAIL.xAxisHeight : X_AXIS_HEIGHT}
                      // Detail: points in the middle of equal day cells (Figma X Axis Labels: one
                      // equal cell per day, the label centered under its point).
                      scale={detail ? 'band' : undefined}
                      padding={
                        detail
                          ? undefined
                          : {
                              left: CHART_GEOMETRY.smallMultiplePointInset,
                              right: CHART_GEOMETRY.smallMultiplePointInset,
                            }
                      }
                      axisLine={false}
                      tickLine={false}
                      tickSize={0}
                      tickMargin={detail ? DETAIL.xLabelGap : X_LABEL_GAP}
                      interval={0}
                      tick={<ChartAxisTick axis="x" />}
                    />
                    {highlight && (
                      <ReferenceArea
                        x1={highlight.from}
                        x2={highlight.to}
                        fill={DATAVIZ.emphasis.selection}
                        fillOpacity={1}
                        stroke="none"
                      />
                    )}
                    {shownPatches.map((patch) => (
                      <ChartPatchLine key={patch.date} x={patch.date} />
                    ))}
                    <Line
                      dataKey="value"
                      stroke={DATAVIZ.period.current}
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
