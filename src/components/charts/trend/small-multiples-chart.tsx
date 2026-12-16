'use client';

import { useState, type ReactNode } from 'react';
import { Line, LineChart, ReferenceArea, ReferenceLine, XAxis, usePlotArea } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  DASH_PATTERN,
  NO_ANIMATION,
  formatCount,
  readNumber,
  COMPARE_LINE,
  COMPARE_PATCH_DASH,
} from '../parts/chart-config';
import { ChartAxisTick } from '../parts/chart-axis-tick';
import { ChartContainer, ChartTooltipBounds } from '../parts/chart-container';
import { chartActiveDot, chartDot, periodDot } from '../parts/chart-dot';
import { ChartPatchLine } from '../parts/patch-line';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import type { ChartDateRange, ChartPatch } from './chart-patch';
import { axisTicks, compareLabelStep, labelDates } from './chart-scale';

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
  /** The same metric over the compare period B, Day N at index N − 1 (with `compare`). */
  compareValues?: readonly (number | null)[];
  /** B's samples for a rate panel (faded B points under 30). */
  compareSamples?: readonly (number | null)[];
}

/** The compare period B of the chart (Figma 1451:11026): its own dates, Day N under Day N. */
export interface SmallMultiplesCompare {
  /** B's dates (MM/DD), the second line of each x label. */
  dates: readonly string[];
  /** Patches inside B at B's dates, drawn at the same Day N as "비교 B · 11/17 패치". */
  patches?: readonly ChartPatch[];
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

// ---------- two periods (Figma Chart / 기간 비교 / 날짜별 선 그래프 1451:11026) ----------

/**
 * Figma 1451:11026 Plot 224: top grid at 32 (patch labels above it at 8), baseline at 176, the two
 * date lines 8 under it (184–220); 5 value ticks.
 */
const COMPARE = {
  plotHeight: 224,
  top: SPACE['32'],
  xAxisHeight: 224 - 176,
  xLabelGap: SPACE['8'],
  /** Patch lines start 14 over the top grid (Figma 18), their label 6 right of the line at 8. */
  patchOverTop: SPACE['12'] + SPACE['2'],
  patchLabelX: SPACE['6'],
  /** y labels end at 38, the plot starts 6 after them (Figma 44); the grid stops 4 short. */
  yLabelColumn: SPACE['40'] + SPACE['4'],
  yLabelGap: SPACE['6'],
  plotRight: SPACE['4'],
} as const;

interface TwoLineTickProps {
  compareDates: readonly string[];
  dates: readonly string[];

  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
}

/**
 * Room a date label takes on the axis: "11/16" in AK/Caption is about 33 wide (measured; the bold
 * estimate of estimateLabelWidth runs 39), and a gap to the next one.
 */
const DATE_LABEL_PITCH = SPACE['40'];

/**
 * x label: the view's date over B's date (AK/Caption, axis label · compare-text). Every date is a
 * point, but only every step-th one from Day 1 is labeled (compareLabelStep: by the days, wider
 * when the plot is too narrow for them); both lines go together.
 */
function TwoLineTick({ compareDates, dates, x, y, index = 0 }: TwoLineTickProps) {
  const plot = usePlotArea();
  const slot = dates.length > 0 ? (plot?.width ?? 0) / dates.length : 0;
  const step = compareLabelStep(dates.length, DATE_LABEL_PITCH, slot);
  if (x == null || y == null || index % step !== 0) return null;
  const top = Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <g data-part="x-label">
      <text
        x={x}
        y={top}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-axis-label text-ak-caption"
      >
        {dates[index]}
      </text>
      <text
        x={x}
        y={top + TYPOGRAPHY.caption.lineHeight}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-period-compare-text text-ak-caption"
      >
        {compareDates[index] ?? ''}
      </text>
    </g>
  );
}

interface PatchMarkLabelProps {
  text: string;
  period: 'A' | 'B';
  /** Lines down from the usual place: 1 for B's label when A has a patch on the same Day N. */
  line?: number;
  viewBox?: { x?: number; y?: number };
}

function PatchMarkLabel({ text, period, line = 0, viewBox }: PatchMarkLabelProps) {
  if (viewBox?.x == null || viewBox.y == null) return null;
  return (
    <text
      x={viewBox.x + COMPARE.patchLabelX}
      // viewBox.y is the line's top (Figma 18): the label's 18 line box ends 8 under it, so its
      // middle is 1 over it (Figma 17); B's under A's goes one line lower.
      y={
        viewBox.y +
        SPACE['8'] -
        CHART_GEOMETRY.captionHalfLine +
        line * TYPOGRAPHY.caption.lineHeight
      }
      data-part="patch-label"
      dominantBaseline="central"
      className={cn(
        'text-ak-caption',
        period === 'B' ? 'fill-ak-viz-period-compare-text' : 'fill-ak-text-secondary',
      )}
    >
      {text}
    </text>
  );
}

interface ComparePanelProps {
  panel: SmallMultiplePanel;
  dates: readonly string[];
  compare: SmallMultiplesCompare;
  patches: readonly ChartPatch[];
  onAnnounce: (text: string) => void;
}

/**
 * One metric over both periods: B's dashed line and hollow points under A's solid line and
 * points, one value axis for both (0 up to the larger of the two), Day N at the same x.
 */
function ComparePanel({ panel, dates, compare, patches, onAnnounce }: ComparePanelProps) {
  const format = panel.formatValue ?? formatCount;
  const all = [...panel.values, ...(panel.compareValues ?? [])];
  const dataMax = Math.max(0, ...all.map((value) => value ?? 0));
  const valueTicks = axisTicks(panel.max, dataMax, DETAIL.tickSegments);
  const top = valueTicks[valueTicks.length - 1] ?? 0;
  const rows = dates.map((date, i) => ({
    date,
    compareDate: compare.dates[i] ?? null,
    value: panel.values[i],
    compare: panel.compareValues?.[i] ?? null,
    n: panel.samples?.[i] ?? undefined,
    bn: panel.compareSamples?.[i] ?? undefined,
  }));
  // A patch line runs from 14 over the top grid to the baseline (Figma 18–176).
  const over = top > 0 ? (top * COMPARE.patchOverTop) / (176 - COMPARE.top) : 0;
  const patchLines = [
    ...patches.map((patch) => ({ x: patch.date, period: 'A' as const, date: patch.date })),
    ...(compare.patches ?? []).flatMap((patch) => {
      const day = compare.dates.indexOf(patch.date);
      return day >= 0 && day < dates.length
        ? [{ x: dates[day], period: 'B' as const, date: patch.date }]
        : [];
    }),
  ];
  return (
    <ChartContainer
      label={panel.title}
      config={{
        value: { label: '조회 A', color: DATAVIZ.period.current, marker: 'line' },
        compare: { label: '비교 B', color: DATAVIZ.period.compareInk, marker: 'dash' },
      }}
    >
      <LineChart
        responsive
        width="100%"
        height={COMPARE.plotHeight}
        data={rows}
        margin={{ ...CHART_GEOMETRY.margin, top: COMPARE.top, right: COMPARE.plotRight, bottom: 0 }}
      >
        <ChartYAxis
          tickCount={valueTicks.length}
          ticks={valueTicks}
          formatValue={format}
          minWidth={COMPARE.yLabelColumn}
          labelGap={COMPARE.yLabelGap}
        />
        <XAxis
          dataKey="date"
          height={COMPARE.xAxisHeight}
          scale="band"
          axisLine={false}
          tickLine={false}
          tickSize={0}
          tickMargin={COMPARE.xLabelGap}
          interval={0}
          tick={<TwoLineTick dates={dates} compareDates={compare.dates} />}
        />
        {patchLines.map((patch) => (
          <ReferenceLine
            key={`${patch.period}-${patch.date}`}
            segment={[
              { x: patch.x, y: 0 },
              { x: patch.x, y: top + over },
            ]}
            ifOverflow="visible"
            stroke={patch.period === 'B' ? DATAVIZ.period.compareInk : DATAVIZ.annotation.patch}
            strokeWidth={BORDER_WIDTH.thin}
            // B's patch line 2/3 (Figma 1451:11007), A's the Patch Line's 4/3.
            strokeDasharray={patch.period === 'B' ? COMPARE_PATCH_DASH : DASH_PATTERN}
            data-period={patch.period}
            label={
              <PatchMarkLabel
                period={patch.period}
                // Both periods patched on this Day N: B's name one line under A's.
                line={
                  patch.period === 'B' &&
                  patchLines.some((other) => other.period === 'A' && other.x === patch.x)
                    ? 1
                    : 0
                }
                text={`${patch.period === 'B' ? '비교 B' : '조회 A'} · ${patch.date} 패치`}
              />
            }
          />
        ))}
        <Line
          dataKey="compare"
          stroke={DATAVIZ.period.compareInk}
          strokeWidth={COMPARE_LINE.width}
          strokeDasharray={COMPARE_LINE.dash}
          strokeLinejoin="round"
          dot={periodDot('B', DATAVIZ.period.compareInk, { sampleKey: 'bn' })}
          activeDot={chartActiveDot()}
          {...NO_ANIMATION}
        />
        <Line
          dataKey="value"
          stroke={DATAVIZ.period.current}
          strokeWidth={STROKE.chartLine}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={periodDot('A', DATAVIZ.period.current, { sampleKey: 'n' })}
          activeDot={chartActiveDot()}
          {...NO_ANIMATION}
        />
        <ChartTooltip
          // A then B (B's line is drawn first, under A's).
          rowOrder="config"
          formatTitle={(date) => {
            const row = rows.find((item) => item.date === date);
            return row?.compareDate ? `${String(date)} · ${row.compareDate}` : String(date);
          }}
          formatValue={(value) => format(value)}
        />
        <ChartAnnouncer
          describe={(date, points) => {
            const a = readNumber(points[0], 'value');
            const b = readNumber(points[0], 'compare');
            const row = rows.find((item) => item.date === date);
            return `${panel.title} · 조회 A ${String(date)} ${a == null ? MISSING : format(a)} · 비교 B ${row?.compareDate ?? ''} ${b == null ? MISSING : format(b)}`;
          }}
          onAnnounce={onAnnounce}
        />
      </LineChart>
    </ChartContainer>
  );
}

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
  /**
   * The compare period B (with layout "detail"): each panel draws its `compareValues` as B
   * (Figma 1451:11026), the x labels get B's dates under the view's, and the legend keeps only
   * the low-sample item. Omit (B empty) for the one-period chart.
   */
  compare?: SmallMultiplesCompare;
  /** Right end of the legend row (Figma 1436:8948: the patch note), with `compare`. */
  legendAside?: ReactNode;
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
  compare,
  legendAside,
}: SmallMultiplesChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const detail = layout === 'detail';
  const shownPatches = showPatches ? patches : [];
  const ticks = labelDates(dates, detail ? DETAIL.xLabels : X_LABELS);
  const plotHeight = detail ? DETAIL.plotHeight : PLOT_HEIGHT;
  return (
    // The panels share one tooltip box (the whole chart): a panel's tooltip may run over the
    // next panel and flips only at the chart's edges (issue #91).
    <ChartTooltipBounds
      role="figure"
      aria-label={label}
      className={cn('flex flex-col', detail ? 'gap-ak-20' : 'gap-ak-16')}
    >
      {compare ? (
        // Figma 1436:8948: the low-sample item on the left, the patch note on the right.
        <div className="flex items-center justify-between gap-ak-16">
          {lowSampleLabel ? (
            <LegendItem
              label={lowSampleLabel}
              shape="circle"
              fill="faded"
              markerClassName="text-ak-viz-period-current"
            />
          ) : (
            <span />
          )}
          {legendAside ? (
            <span className="text-ak-body-s text-ak-text-secondary">{legendAside}</span>
          ) : null}
        </div>
      ) : (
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
      )}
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
                {compare ? (
                  <ComparePanel
                    panel={panel}
                    dates={dates}
                    compare={compare}
                    patches={shownPatches}
                    onAnnounce={setAnnouncement}
                  />
                ) : (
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
                )}
              </div>
            );
          })}
        </div>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartTooltipBounds>
  );
}
