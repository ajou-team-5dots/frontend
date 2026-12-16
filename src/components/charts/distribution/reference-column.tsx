'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Bar, BarChart, DefaultZIndexes, LabelList, ReferenceLine, XAxis } from 'recharts';

import { ChartBar } from '@/components/charts/parts/bar';
import {
  CHART_GEOMETRY,
  LOW_SAMPLE_MIN,
  NO_ANIMATION,
  formatCount,
  type ChartConfig,
} from '@/components/charts/parts/chart-config';
import { ChartContainer } from '@/components/charts/parts/chart-container';
import { periodBarShape } from '@/components/charts/parts/period-bar';
import {
  ChartReferenceLine,
  type ChartLineViewBox,
} from '@/components/charts/parts/reference-line';
import { ChartTooltip } from '@/components/charts/parts/tooltip';
import { ChartYAxis } from '@/components/charts/parts/y-axis';
import { labelBox, stackLabels } from '@/components/charts/parts/label-collision';
import { estimateLabelWidth } from '@/components/charts/parts/stack-segment';
import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';
import { useElementWidth } from '@/hooks/use-element-width';

import { formatFixed, formatPercent, niceMaxIn, ticksTo } from './scale';

/** One ordered group (level band, armor or weapon tier). */
export interface ReferenceColumnDatum {
  group: string;
  /** null when the group has no encounters: no bar, "–" over the baseline (not 0). */
  value: number | null;
  /**
   * Distinct players, shown under the group name ("n명"). null when the API hides a count under 5
   * (SCREEN_API_GUIDE.md readiness `players`): "5명 미만".
   */
  players: number | null;
  /** Encounters behind the value. Under 30 draws the bar in viz/low-sample. */
  encounters: number;
}

interface ReferenceColumnProps {
  /** Accessible name of the chart (role="figure"), e.g. "처치 비율". */
  label: string;
  data: readonly ReferenceColumnDatum[];
  /**
   * The same groups over the compare period B, in the same order. With it the chart draws the
   * period comparison (Figma 1451:11856): A · B bars per group, "A명 B명" under the name, and the
   * reference as the A color's solid line ("A 전체 0.00").
   */
  compare?: readonly ReferenceColumnDatum[] | null;
  /** Legend name of the bars, e.g. "처치 비율". */
  seriesLabel: string;
  /** The monster's overall value as a dashed line, e.g. { value: 95.9, label: '전체 95.9%' }. */
  reference?: { value: number; label: string };
  /**
   * Keep the reference label's right gutter without a line, so charts placed 2×2 share one plot
   * width and the same group sits at the same x (Figma description).
   */
  referenceGutter?: boolean;
  /** Top of the value axis (ticks 0 · half · max). Default: a nice number above the largest. */
  max?: number;
  /**
   * Unit after each bar value: '%' → "93.7%", '회/일' → "63.6회/일", '초' → "2.1초", '' → "0.81".
   * A string, not a formatter, so a Server Component can pass it (no function props). Axis
   * ticks are plain numbers with thousands separators (0 · 40 · 80), with "%" on a % axis.
   */
  valueSuffix?: string;
  /**
   * Decimals of the bar values, always written (monster.js prep): 1 for rates, encounters per
   * day and seconds ("100.0%", "0.0회/일"), 2 for deaths per 100 ("0.00").
   */
  decimals?: number;
  /**
   * Write every tick with `decimals` digits, whole ones too (Figma 315:630 사망: "0.00 · 0.50 ·
   * 1.00"). Otherwise whole ticks read as counts (Figma 교전 수 "0 · 40 · 80") and only
   * fractional ones take the digits.
   */
  fixedTicks?: boolean;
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
/** The API leaves out player counts under this (readiness `players: null`). */
const PLAYERS_HIDDEN_BELOW = 5;
const X_AXIS_HEIGHT = NAME_GAP + PLAYERS_OFFSET + LINE_HEIGHT;
const PLOT_TOP = SPACE['8'];
/** Figma bar width 48 (56% of an 85.7 group, document 03.3 "50–60%"), centered in the group. */
const BAR_SIZE = SPACE['48'];
// Figma leaves 60 right of the plot (description: about 76), and "전체 95.9%" spills 10 past the
// 700 frame (Figma 오타 판단): the label gets 6 + 64 so it stays inside.
const REFERENCE_MARGIN = CHART_GEOMETRY.referenceLabelGap + SPACE['64'];
// Value label backgrounds (Figma 1043:13756, 315:708): bg/surface 16 high, 1 inside the 18 line
// box, the text plus about 7 each side ("1.1초" in a 40 box); 6, the nearest token (Figma 오타
// 판단). A label over the reference line breaks the line.
const LABEL_BG_HEIGHT = SPACE['16'];
const LABEL_BG_PAD = SPACE['6'];
/** Above the reference line (zIndex 400) and the bars (300), like recharts labels. */
const LABEL_Z_INDEX = 2000;

interface ValueLabelProps {
  formatValue: (value: number | null) => string;
  values: readonly (number | null)[];
  // Filled in by recharts when it clones the label element.
  x?: number | string;
  y?: number | string;
  width?: number | string;
  index?: number;
}

/**
 * Bar value AK/Caption text/primary 4 above the bar, on a bg/surface box that breaks the
 * reference line where they cross (Figma description). The box is measured from the text.
 */
function ValueLabel({ formatValue, values, x, y, width, index }: ValueLabelProps) {
  const textRef = useRef<SVGTextElement>(null);
  const [textWidth, setTextWidth] = useState(0);
  const text = index == null ? '' : formatValue(values[index] ?? null);
  useLayoutEffect(() => {
    let mounted = true;
    const measure = () => {
      if (mounted) setTextWidth(textRef.current?.getBBox().width ?? 0);
    };
    measure();
    // Measure again once the web font is in, so the box fits Pretendard and not the fallback.
    document.fonts.ready.then(measure).catch(() => {});
    return () => {
      mounted = false;
    };
  }, [text]);
  if (x == null || y == null || index == null) return null;
  const cx = Number(x) + Number(width ?? 0) / 2;
  const middle = Number(y) - CHART_GEOMETRY.barLabelGap - CHART_GEOMETRY.captionHalfLine;
  return (
    <g data-part="value-label">
      {textWidth > 0 && (
        <rect
          x={cx - textWidth / 2 - LABEL_BG_PAD}
          y={middle - LABEL_BG_HEIGHT / 2}
          width={textWidth + LABEL_BG_PAD * 2}
          height={LABEL_BG_HEIGHT}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={textRef}
        x={cx}
        y={middle}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-text-primary text-ak-caption"
      >
        {text}
      </text>
    </g>
  );
}

interface GroupTickProps {
  playersByGroup: ReadonlyMap<string, number | null>;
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
      {players !== undefined && (
        <text
          x={x}
          y={nameY + PLAYERS_OFFSET}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-text-secondary"
        >
          {players === null ? `${PLAYERS_HIDDEN_BELOW}명 미만` : `${formatCount(players)}명`}
        </text>
      )}
    </g>
  );
}

// ---------- 기간 비교 (Figma 1451:11856) ----------

// Bars 32 wide, A and B 4 apart (Figma "A 철" 338.1, "B 철" 374.1). "A명" ends 3 left of the
// group's middle and "B명" starts 3 right of it (Figma 41-wide boxes at 88 and 94 around 91).
// The reference ("A 전체 0.00", AK/Label/S-Strong viz/period/current) needs 6 + about 83 on the
// right: 6 + 64 + 20 (no token that large). Hard values in Figma (no token).
const PAIR_BAR_SIZE = SPACE['32'];
const PAIR_GAP = SPACE['4'];
const PLAYERS_HALF_GAP = 3;
/**
 * Figma 789 frames (315:587): the plot starts at 44 and the y labels end at 38, not the Y Axis
 * part's 48 / 40. Only the period comparison; the single-period chart keeps 48 / 40.
 */
const PAIR_Y_AXIS_WIDTH = SPACE['40'] + SPACE['4'];
const PAIR_Y_TICK_MARGIN = SPACE['6'];
/** The value's 18 line box ends 1 above the bar (Figma 315:587 "A 63.6" 37.13 + 18, bar 56.13). */
const PAIR_LABEL_GAP = 1;
const PERIOD_REFERENCE_MARGIN = CHART_GEOMETRY.referenceLabelGap + SPACE['64'] + SPACE['20'];

/** Two counts share a group here, so a hidden count reads "<5명" (not "5명 미만", which overlaps). */
const playersText = (players: number | null) =>
  players === null ? `<${PLAYERS_HIDDEN_BELOW}명` : `${formatCount(players)}명`;

/**
 * A bar's tooltip value: the value as its label writes it, then the encounters and players
 * behind it, and "표본 부족" under LOW_SAMPLE_MIN encounters, e.g. "93.4% · 교전 120회 · 12명".
 * A group without encounters reads "–" only.
 */
function sampleTooltip(value: string, encounters: number, players: string): string {
  if (encounters === 0) return value;
  const low = encounters < LOW_SAMPLE_MIN ? ' · 표본 부족' : '';
  return `${value} · 교전 ${formatCount(encounters)}회 · ${players}${low}`;
}

/** The datum recharts hands a tooltip row (the chart's own data rows). */
const fieldOf = (datum: unknown, key: string): unknown =>
  typeof datum === 'object' && datum !== null ? (datum as Record<string, unknown>)[key] : undefined;
const numberOr = (value: unknown, fallback: number | null) =>
  typeof value === 'number' ? value : fallback;

interface PeriodGroupTickProps {
  /** A's players and B's datum (undefined: no B for the group, so no B count). */
  players: ReadonlyMap<string, readonly [number | null, ReferenceColumnDatum | undefined]>;
  /** The groups are too narrow for "A명 B명" side by side: B's count goes under A's. */
  stacked?: boolean;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
}

/** Group name over "A명 B명": A AK/Label/S-Strong viz/period/current, B AK/Caption compare-text. */
function PeriodGroupTick({ players, stacked = false, x, y, payload }: PeriodGroupTickProps) {
  if (x == null || y == null) return null;
  const group = String(payload?.value ?? '');
  const [a, b] = players.get(group) ?? [null, undefined];
  const nameY = Number(y) + CHART_GEOMETRY.captionHalfLine;
  const cx = Number(x);
  return (
    <g data-part="group-tick">
      <text
        x={cx}
        y={nameY}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-axis-label text-ak-caption"
      >
        {group}
      </text>
      <text
        x={stacked ? cx : cx - PLAYERS_HALF_GAP}
        y={nameY + PLAYERS_OFFSET}
        textAnchor={stacked ? 'middle' : 'end'}
        dominantBaseline="central"
        className="fill-ak-viz-period-current text-ak-label-s-strong"
        data-period="A"
      >
        {playersText(a)}
      </text>
      {b && (
        <text
          x={stacked ? cx : cx + PLAYERS_HALF_GAP}
          y={nameY + PLAYERS_OFFSET * (stacked ? 2 : 1)}
          textAnchor={stacked ? 'middle' : 'start'}
          dominantBaseline="central"
          className="fill-ak-viz-period-compare-text text-ak-caption"
          data-period="B"
        >
          {playersText(b.players)}
        </text>
      )}
    </g>
  );
}

/**
 * Tick text: a % axis as percents (0% · 50% · 100%); whole ticks as counts (0 · 40 · 80); ticks
 * with a fraction in the values' decimals (Figma 315:630 "0.00 · 0.50 · 1.00", #109).
 */
function tickFormat(
  ticks: readonly number[],
  valueSuffix: string,
  decimals: number,
  fixed: boolean,
) {
  if (valueSuffix === '%') return formatPercent;
  if (!fixed && ticks.every((tick) => Number.isInteger(tick))) return formatCount;
  // The axis top comes from niceMaxIn, so every tick is exact in the values' digits.
  return (value: number) => formatFixed(value, decimals);
}

/** Value labels this close (px) count as colliding (#89). */
const PAIR_LABEL_CLEAR = SPACE['2'];

/**
 * A pair value label's estimated width (A with a value AK/Label/S-Strong, else AK/Caption), a
 * little over the drawn one. Both the collision boxes (stackLabels) and the drawn label's
 * clampAnchor use it, so they agree on where a label sits and the drawn text stays inside the box
 * the collisions were worked out with (#110 review).
 */
function pairLabelWidth(period: 'A' | 'B', value: number | null, text: string): number {
  const size =
    period === 'A' && value != null
      ? TYPOGRAPHY.label.sStrong.fontSize
      : TYPOGRAPHY.caption.fontSize;
  return estimateLabelWidth(text, size);
}

/**
 * A pair label's anchor kept inside the plot: A (anchored at its end) no further left than the
 * plot's left plus its width, B (anchored at its start) no further right than the plot's right
 * less 2 and its width.
 */
function clampAnchor(
  period: 'A' | 'B',
  anchor: number,
  width: number,
  [left, right]: readonly [number, number],
): number {
  return period === 'A'
    ? Math.max(anchor, left + width)
    : Math.min(anchor, right - PAIR_LABEL_CLEAR - width);
}

interface PeriodValueLabelProps {
  period: 'A' | 'B';
  formatValue: (value: number | null) => string;
  values: readonly (number | null)[];
  /** Vertical shift of every value label (A, B per group) from stackLabels. */
  shifts: readonly number[];
  /**
   * The plot's left and right in the svg (after the y labels, before the reference gutter): a
   * label stays inside, 2 clear of the right end, so the last B never meets "A 전체 …".
   */
  bounds?: readonly [number, number];
  // Filled in by recharts when it clones the label element.
  x?: number | string;
  y?: number | string;
  width?: number | string;
  index?: number;
}

/**
 * Bar value 4 above the bar: A AK/Label/S-Strong viz/period/current, B AK/Caption compare-text;
 * a group without a value reads "–" (A in text/secondary). A bg/surface box breaks the reference
 * line under the text. Like the "A명 B명" row, the pair hugs the group's middle (Figma 315:591,
 * #109): A ends 3 left of it, B starts 3 right of it, so the two never meet over the 4 gap.
 */
function PeriodValueLabel({
  period,
  formatValue,
  values,
  shifts,
  bounds,
  x,
  y,
  width,
  index,
}: PeriodValueLabelProps) {
  const textRef = useRef<SVGTextElement>(null);
  const [textWidth, setTextWidth] = useState(0);
  const value = index == null ? null : (values[index] ?? null);
  const text = index == null ? '' : formatValue(value);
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
  if (x == null || y == null || index == null) return null;
  // The group's middle: right of A's bar, left of B's (the pair is 4 apart).
  const middle0 =
    period === 'A' ? Number(x) + Number(width ?? 0) + PAIR_GAP / 2 : Number(x) - PAIR_GAP / 2;
  const hug = middle0 + (period === 'A' ? -PLAYERS_HALF_GAP : PLAYERS_HALF_GAP);
  const anchor = bounds
    ? clampAnchor(period, hug, pairLabelWidth(period, value, text), bounds)
    : hug;
  const boxLeft = period === 'A' ? anchor - textWidth : anchor;
  const shift = shifts[index * 2 + (period === 'A' ? 0 : 1)] ?? 0;
  const middle = Number(y) - PAIR_LABEL_GAP - CHART_GEOMETRY.captionHalfLine + shift;
  let className = 'fill-ak-viz-period-compare-text text-ak-caption';
  if (period === 'A') {
    className =
      value == null
        ? 'fill-ak-text-secondary text-ak-caption'
        : 'fill-ak-viz-period-current text-ak-label-s-strong';
  }
  return (
    <g data-part="value-label" data-period={period}>
      {textWidth > 0 && (
        <rect
          x={boxLeft - CHART_GEOMETRY.barLabelGap / 2}
          y={middle - LABEL_BG_HEIGHT / 2}
          width={textWidth + CHART_GEOMETRY.barLabelGap}
          height={LABEL_BG_HEIGHT}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={textRef}
        x={anchor}
        y={middle}
        textAnchor={period === 'A' ? 'end' : 'start'}
        dominantBaseline="central"
        className={className}
      >
        {text}
      </text>
    </g>
  );
}

/**
 * "A 전체 0.00": 6 right of the line's end, AK/Label/S-Strong viz/period/current, its middle on
 * the line; on a line at the baseline (an overall of 0) it sits just above it (Figma 315:630 "A
 * 전체 0.00" 186–204), clear of the axis labels under the plot.
 */
function PeriodReferenceLabel({
  text,
  floor,
  viewBox,
}: {
  text: string;
  /** The baseline's y: the label's bottom stays on or above it. */
  floor: number;
  viewBox?: ChartLineViewBox;
}) {
  if (viewBox?.x == null || viewBox.y == null) return null;
  return (
    <text
      x={viewBox.x + (viewBox.width ?? 0) + CHART_GEOMETRY.referenceLabelGap}
      y={Math.min(viewBox.y, floor - CHART_GEOMETRY.captionHalfLine)}
      dominantBaseline="central"
      className="fill-ak-viz-period-current text-ak-label-s-strong"
    >
      {text}
    </text>
  );
}

/**
 * Figma Chart / 분포와 비교 / 기준선 세로 막대 (326:1692): a value per ordered group on a 0-based
 * axis, the monster's overall value as a dashed reference line, and the players behind each group
 * under its name. Groups under 30 encounters are drawn in viz/low-sample (the legend says so);
 * groups without encounters (null) have no bar and read "–".
 */
export function ReferenceColumn({
  label,
  data,
  compare,
  seriesLabel,
  reference,
  referenceGutter = false,
  max,
  valueSuffix = '',
  decimals = 0,
  fixedTicks = false,
  showLegend = true,
  height = 220,
  className,
}: ReferenceColumnProps) {
  const [chartRef, chartWidth] = useElementWidth<HTMLDivElement>();
  if (data.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={height} />
      </div>
    );
  }
  const values = data.map((datum) => datum.value);
  const largest = Math.max(0, reference?.value ?? 0, ...values.map((value) => value ?? 0));
  const top = max ?? niceMaxIn(largest, decimals);
  const config: ChartConfig = {
    value: { label: seriesLabel, color: DATAVIZ.period.current, marker: 'bar' },
  };
  const playersByGroup = new Map(data.map((datum) => [datum.group, datum.players]));
  // A null group still gets a 0 bar slot so its "–" label sits over the baseline.
  const bars = data.map((datum) => ({ ...datum, value: datum.value ?? 0, rawValue: datum.value }));
  const formatValue = (value: number | null) =>
    value == null ? '–' : `${formatFixed(value, decimals)}${valueSuffix}`;
  // One player count per group here, so a hidden count reads as under the name: "5명 미만".
  const singleTooltip = (datum: unknown) => {
    const raw = numberOr(fieldOf(datum, 'rawValue'), null);
    const people = numberOr(fieldOf(datum, 'players'), null);
    return sampleTooltip(
      formatValue(raw),
      raw == null ? 0 : (numberOr(fieldOf(datum, 'encounters'), 0) ?? 0),
      people === null ? `${PLAYERS_HIDDEN_BELOW}명 미만` : `${formatCount(people)}명`,
    );
  };
  if (compare) {
    // B pairs with A by group: a B datum in a different slot is dropped (no B bar or count there).
    const paired = data.map((datum, i) =>
      compare[i]?.group === datum.group ? compare[i] : undefined,
    );
    const compareValues = paired.map((datum) => datum?.value ?? null);
    const pairTop =
      max ?? niceMaxIn(Math.max(largest, ...compareValues.map((value) => value ?? 0)), decimals);
    const pairs = data.map((datum, i) => ({
      group: datum.group,
      value: datum.value ?? 0,
      encounters: datum.encounters,
      compareValue: paired[i]?.value ?? 0,
      compareEncounters: paired[i]?.encounters ?? 0,
      // The tooltip's: a missing value reads "–", not the 0 slot the bar takes.
      rawValue: datum.value,
      rawCompare: paired[i]?.value ?? null,
      players: datum.players,
      comparePlayers: paired[i]?.players ?? null,
    }));
    const pairTooltip = (key: string, datum: unknown) => {
      const b = key === 'compareValue';
      const raw = numberOr(fieldOf(datum, b ? 'rawCompare' : 'rawValue'), null);
      const n = numberOr(fieldOf(datum, b ? 'compareEncounters' : 'encounters'), 0) ?? 0;
      const people = numberOr(fieldOf(datum, b ? 'comparePlayers' : 'players'), null);
      return sampleTooltip(formatValue(raw), raw == null ? 0 : n, playersText(people));
    };
    const players = new Map(
      data.map((datum, i) => [datum.group, [datum.players, paired[i]] as const] as const),
    );
    // "A명 B명" side by side needs both counts, 6 between and 4 to the next group; narrower
    // groups (1280–1440 screens) put B's count under A's, a line lower.
    const rightMargin = reference || referenceGutter ? PERIOD_REFERENCE_MARGIN : 0;
    const groupWidth = (chartWidth - PAIR_Y_AXIS_WIDTH - rightMargin) / data.length;
    const countsWidth = Math.max(
      ...data.map(
        (datum, i) =>
          estimateLabelWidth(playersText(datum.players), TYPOGRAPHY.label.sStrong.fontSize) +
          (paired[i]
            ? PLAYERS_HALF_GAP * 2 +
              estimateLabelWidth(
                playersText(paired[i]?.players ?? null),
                TYPOGRAPHY.caption.fontSize,
              )
            : 0),
      ),
    );
    const stacked = chartWidth > 0 && groupWidth < countsWidth + SPACE['4'];
    const axisHeight = X_AXIS_HEIGHT + (stacked ? PLAYERS_OFFSET : 0);
    // Bars 32 (Figma) while the pair takes at most 80% of its group; narrower groups shrink them
    // so a pair never reaches into the next group.
    const barSize =
      chartWidth > 0
        ? Math.min(PAIR_BAR_SIZE, Math.max(SPACE['4'], (groupWidth * 0.8 - PAIR_GAP) / 2))
        : PAIR_BAR_SIZE;
    // Every value label's box (A, B per group, the plot's px), so none overlaps another: a pair
    // and its neighbours alike (stackLabels). Before the chart is measured, Figma's places.
    const plotHeight = height - PLOT_TOP - axisHeight;
    const labelBounds: readonly [number, number] | undefined =
      chartWidth > 0 ? [PAIR_Y_AXIS_WIDTH, chartWidth - rightMargin] : undefined;
    const labelShifts =
      chartWidth > 0
        ? stackLabels(
            data.flatMap((_, i) =>
              (['A', 'B'] as const).map((period) => {
                const v = period === 'A' ? values[i] : compareValues[i];
                const barTop = PLOT_TOP + (1 - (v ?? 0) / pairTop) * plotHeight;
                const width = pairLabelWidth(period, v, formatValue(v));
                // A ends 3 left of the group's middle, B starts 3 right of it, inside the plot
                // (PeriodValueLabel, clampAnchor; here the plot starts at 0).
                const hug =
                  groupWidth * (i + 0.5) + (period === 'A' ? -PLAYERS_HALF_GAP : PLAYERS_HALF_GAP);
                const anchor = clampAnchor(period, hug, width, [0, groupWidth * data.length]);
                const center = anchor + ((period === 'A' ? -1 : 1) * width) / 2;
                return labelBox(
                  center,
                  barTop - PAIR_LABEL_GAP - CHART_GEOMETRY.captionHalfLine,
                  width,
                  // The text's own box (about 17 for 13px), not the 16 backing.
                  CHART_GEOMETRY.captionHalfLine * 2,
                );
              }),
            ),
            { gap: PAIR_LABEL_CLEAR, minTop: 0, maxBottom: PLOT_TOP + plotHeight },
          ).shifts
        : [];
    const pairConfig: ChartConfig = {
      value: { label: `${seriesLabel} · 조회 A`, color: DATAVIZ.period.current, marker: 'bar' },
      compareValue: {
        label: `${seriesLabel} · 비교 B`,
        color: DATAVIZ.period.compareInk,
        marker: 'bar',
      },
    };
    return (
      <ChartContainer
        ref={chartRef}
        config={pairConfig}
        label={label}
        className={cn('flex flex-col gap-ak-16', className)}
      >
        {showLegend && (
          <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
            {reference && (
              <LegendItem
                label="조회 A 전체"
                shape="line"
                markerClassName="text-ak-viz-period-current"
              />
            )}
            <LegendItem
              label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
              fill="hatch"
              // Figma 315:578: the swatch in viz/axis/label (#456565), not the A color.
              markerClassName="text-ak-viz-axis-label"
            />
          </div>
        )}
        <BarChart
          responsive
          width="100%"
          height={height}
          data={pairs}
          barSize={barSize}
          barGap={PAIR_GAP}
          margin={{ top: PLOT_TOP, right: rightMargin, bottom: 0, left: 0 }}
        >
          <ChartYAxis
            max={pairTop}
            ticks={ticksTo(pairTop)}
            formatValue={tickFormat(ticksTo(pairTop), valueSuffix, decimals, fixedTicks)}
            width={PAIR_Y_AXIS_WIDTH}
            tickMargin={PAIR_Y_TICK_MARGIN}
          />
          <XAxis
            dataKey="group"
            height={axisHeight}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={NAME_GAP}
            interval={0}
            tick={<PeriodGroupTick players={players} stacked={stacked} />}
          />
          {/* Behind the bars (Figma: 조회 A 전체 값, 막대 뒤). */}
          {reference && (
            <ReferenceLine
              y={reference.value}
              stroke={DATAVIZ.period.current}
              strokeWidth={STROKE.chartReference}
              zIndex={DefaultZIndexes.bar - 1}
              label={<PeriodReferenceLabel text={reference.label} floor={PLOT_TOP + plotHeight} />}
            />
          )}
          <Bar
            dataKey="value"
            name={pairConfig.value.label}
            fill={DATAVIZ.period.current}
            shape={periodBarShape('A', { sampleKey: 'encounters' })}
            {...NO_ANIMATION}
          >
            <LabelList
              dataKey="value"
              zIndex={LABEL_Z_INDEX}
              content={
                <PeriodValueLabel
                  period="A"
                  formatValue={formatValue}
                  values={values}
                  shifts={labelShifts}
                  bounds={labelBounds}
                />
              }
            />
          </Bar>
          <Bar
            dataKey="compareValue"
            name={pairConfig.compareValue.label}
            fill={DATAVIZ.period.compareFill}
            shape={periodBarShape('B', { sampleKey: 'compareEncounters' })}
            {...NO_ANIMATION}
          >
            <LabelList
              dataKey="compareValue"
              zIndex={LABEL_Z_INDEX}
              content={
                <PeriodValueLabel
                  period="B"
                  formatValue={formatValue}
                  values={compareValues}
                  shifts={labelShifts}
                  bounds={labelBounds}
                />
              }
            />
          </Bar>
          {/* Bar chart: no guide (Figma Hover Target Show guide off); A then B per group. */}
          <ChartTooltip cursor={false} formatValue={(_, key, datum) => pairTooltip(key, datum)} />
        </BarChart>
      </ChartContainer>
    );
  }
  return (
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col gap-ak-16', className)}
    >
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
          <LegendItem label={seriesLabel} markerClassName="text-ak-viz-period-current" />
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
        data={bars}
        barSize={BAR_SIZE}
        margin={{
          top: PLOT_TOP,
          right: reference || referenceGutter ? REFERENCE_MARGIN : 0,
          bottom: 0,
          left: 0,
        }}
      >
        <ChartYAxis
          max={top}
          ticks={ticksTo(top)}
          formatValue={tickFormat(ticksTo(top), valueSuffix, decimals, fixedTicks)}
        />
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
        <ChartBar dataKey="value" name={seriesLabel} sampleKey="encounters" showValue={false}>
          <LabelList
            dataKey="value"
            zIndex={LABEL_Z_INDEX}
            content={<ValueLabel formatValue={formatValue} values={values} />}
          />
        </ChartBar>
        {reference && <ChartReferenceLine y={reference.value} label={reference.label} />}
        <ChartTooltip cursor={false} formatValue={(_, __, datum) => singleTooltip(datum)} />
      </BarChart>
    </ChartContainer>
  );
}
