'use client';

import { useId } from 'react';
import { BarChart, XAxis, YAxis } from 'recharts';

import { LegendItem } from '@/components/display/legend-item';
import { useElementWidth } from '@/hooks/use-element-width';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, SIZE, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  inkFor,
  sequentialSeries,
  vizTextClass,
  type ChartConfig,
} from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartHatch } from '../parts/hatch';
import { ChartSegmentHoverTarget } from '../parts/hover-target';
import { PeriodChip } from '../parts/period-chip';
import type { ChartPeriod } from '../parts/period-bar';
import { ChartStackSegment, SegmentLabel } from '../parts/stack-segment';
import { MISSING } from '../parts/tooltip';

/** An ordered bin (level range, armor slots, encounter count, time) or a non-ordered extra. */
export interface ShareBin {
  key: string;
  label: string;
  /**
   * A DATAVIZ color instead of the sequential step, for bins that are categories rather than an
   * order (던전 상세 309:101 런 유형: activity/gather · mixed · combat).
   */
  color?: string;
}

/** Head over the runs-per-day column (던전 상세 309:101 Column head "런 수" / "런/일"). */
export interface ShareColumnHead {
  title: string;
  unit: string;
}

/** The same row over the compare period B (Figma 1451:11206: the B bar under the A bar). */
export interface SequentialShareCompare {
  /** Percent per bin key over B (sums to 100). */
  values: Readonly<Record<string, number>>;
  /** Runs per day over B; null reads "–". */
  perDay: number | null;
  /** Under 30 runs over B: hatch + value chips. */
  lowSample: boolean;
}

/** One stage (row): percent per bin key (sums to 100) and the runs behind it. */
export interface SequentialShareRow {
  key: string;
  label: string;
  /** Percent per bin key over the query period (sums to 100). */
  values: Readonly<Record<string, number>>;
  /** Runs per day (right column, "7.1런/일"); null reads "–". */
  perDay: number | null;
  /**
   * Low-sample row, decided by the data layer (analysis dungeon.js: under 30 runs in the
   * period): hatch + value chips, name in text/tertiary.
   */
  lowSample: boolean;
  /**
   * The row over the compare period B. When any row has it the chart draws the two-period layout
   * (Figma 1451:11206); a row without it then shows its A bar only.
   */
  compare?: SequentialShareCompare;
}

const formatPerDay = (value: number | null) =>
  value == null ? MISSING : value.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

/** Bar height 24 (Figma 03.5 Spec 299:844, dense detail bars) = size/target/min. */
const BAR_HEIGHT = SIZE.target.min;

/**
 * layout="detail" (던전 상세 309:101, Chart · 입장 시 레벨 310:421 and its siblings): bars 28 with
 * AK/Label/S-Strong values, 64 for the stage names and 89 for runs per day, the overall row's
 * divider 6 under its bar and 7 over the next, stage bars 10 apart and 10 under the last (Plot
 * 194 for 5 rows), legend row 12 above the plot.
 */
const DETAIL_BAR_HEIGHT = 28;

export type ShareBarLayout = 'compact' | 'detail';

interface ShareBarProps {
  row: SequentialShareRow;
  lowSample: boolean;
  config: ChartConfig;
  formatShare: (value: number) => string;
  detail: boolean;
  labelBins: boolean;
}

function ShareBar({ row, lowSample, config, formatShare, detail, labelBins }: ShareBarProps) {
  const keys = Object.keys(config).filter((key) => (row.values[key] ?? 0) > 0);
  return (
    <BarChart
      responsive
      width="100%"
      height={detail ? DETAIL_BAR_HEIGHT : BAR_HEIGHT}
      data={[{ label: row.label, ...row.values }]}
      layout="vertical"
      stackOffset="expand"
      barCategoryGap={0}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      <XAxis type="number" hide domain={[0, 1]} />
      <YAxis type="category" dataKey="label" hide />
      {/*
        AK/Caption inside (light on seq-teal 5–6). Under 32 wide no label at all: the Figma node
        (326:1417, 2단계 80–99 ≈ 27 wide) has none, outside or inside. The value is still read
        out in the row's screen-reader sentence (describe).
      */}
      {keys.map((key) => (
        <ChartStackSegment
          key={key}
          dataKey={key}
          fill={config[key].color}
          labelText={detail ? 'label-s-strong' : 'caption'}
          narrowLabel="none"
          lowSample={lowSample}
          formatValue={formatShare}
          formatWideValue={
            labelBins ? (value) => `${config[key].label} ${formatShare(value)}` : undefined
          }
          formatTooltip={(value) => `${config[key].label} ${formatShare(value)}`}
        />
      ))}
    </BarChart>
  );
}

// ---------- two periods (Figma Chart / 기간 비교 / 100% 누적 가로 막대 1451:11206) ----------

/**
 * Figma 1451:11206 geometry: per stage the A bar (24) and 8 under it the B bar (18, its 1px
 * compare-ink outline); segments 1 apart (the bg/surface gap ends each one but the last); stages
 * 18 apart, the overall row's divider 10 under its B bar and 7 over the next stage.
 */
const COMPARE_GEOMETRY = {
  aHeight: SIZE.target.min,
  gap: 8,
  bHeight: TYPOGRAPHY.caption.lineHeight,
  segmentGap: BORDER_WIDTH.thin,
} as const;
/** Figma "Label chip" on a B bar: 14 high (no token: 12 + 2). */
const B_CHIP_HEIGHT = SPACE['12'] + SPACE['2'];
const COMPARE_ROW_HEIGHT =
  COMPARE_GEOMETRY.aHeight + COMPARE_GEOMETRY.gap + COMPARE_GEOMETRY.bHeight;

/** Fills on which a value label is text/on-action (contrast with text/primary under 4.5). */
const LIGHT_B_FILLS: readonly string[] = [DATAVIZ.seqGray[5], DATAVIZ.activityCompare.combat];

/** B's color for each A color: the same seq step in gray, the activity's compare color. */
function compareColorOf(color: string): string {
  const teal = DATAVIZ.seqTeal.indexOf(color as (typeof DATAVIZ.seqTeal)[number]);
  if (teal >= 0) return DATAVIZ.seqGray[teal];
  if (color === DATAVIZ.activity.gather) return DATAVIZ.activityCompare.gather;
  if (color === DATAVIZ.activity.mixed) return DATAVIZ.activityCompare.mixed;
  if (color === DATAVIZ.activity.combat) return DATAVIZ.activityCompare.combat;
  return DATAVIZ.period.compareFill;
}

interface CompareSegment {
  key: string;
  /** Left edge and width in px (the gap already taken off the width). */
  x: number;
  width: number;
  share: number;
  fill: string;
  /** "다음 없음": bg/surface with a 1px outline (teal-4 for A, compare-ink for B). */
  outline?: string;
}

/** Outline of a "다음 없음" segment (Figma 312:635): A seq-teal-4, B compare-ink. */
const EXTRA_OUTLINE: Record<ChartPeriod, string> = {
  A: DATAVIZ.seqTeal[3],
  B: DATAVIZ.period.compareInk,
};

/** Segments of one bar (only bins over 0%), left to right, 1px apart. */
function segmentsOf(
  values: Readonly<Record<string, number>>,
  bins: readonly CompareBin[],
  width: number,
  period: ChartPeriod,
): CompareSegment[] {
  const shown = bins.filter((bin) => (values[bin.key] ?? 0) > 0);
  const total = shown.reduce((sum, bin) => sum + (values[bin.key] ?? 0), 0);
  let start = 0;
  return shown.map((bin, i) => {
    const share = values[bin.key] ?? 0;
    const x = total > 0 ? (start / total) * width : 0;
    start += share;
    const end = total > 0 ? (start / total) * width : 0;
    const last = i === shown.length - 1;
    return {
      key: bin.key,
      x,
      width: Math.max(0, end - x - (last ? 0 : COMPARE_GEOMETRY.segmentGap)),
      share,
      fill: period === 'A' ? bin.color : bin.compareColor,
      outline: bin.extra ? EXTRA_OUTLINE[period] : undefined,
    };
  });
}

/**
 * x of each inner boundary (after bin 1 … n−1) of a bar, in px. The cumulative share of the bins
 * so far, whether or not a bin has a segment, so boundary k is the same edge in A and B.
 */
function boundariesOf(
  values: Readonly<Record<string, number>>,
  bins: readonly CompareBin[],
  width: number,
): number[] {
  const total = bins.reduce((sum, bin) => sum + (values[bin.key] ?? 0), 0);
  let sum = 0;
  return bins.slice(0, -1).map((bin) => {
    sum += values[bin.key] ?? 0;
    return total > 0 ? (sum / total) * width : 0;
  });
}

interface CompareBin extends ShareBin {
  color: string;
  compareColor: string;
  extra?: boolean;
}

interface CompareBarProps {
  segments: readonly CompareSegment[];
  y: number;
  height: number;
  period: ChartPeriod;
  lowSample: boolean;
  formatShare: (value: number) => string;
  labelOf: (key: string) => string;
  width: number;
  /** clipPath around the bars' box (the svg): see CompareRowBars. */
  clipId: string;
}

/** One period's bar: segments, the hatch when low-sample, values inside, B's outline. */
function CompareBar({
  segments,
  y,
  height,
  period,
  lowSample,
  formatShare,
  labelOf,
  width,
  clipId,
}: CompareBarProps) {
  const half = BORDER_WIDTH.thin / 2;
  return (
    <g data-period={period} data-sample={lowSample ? 'low' : undefined}>
      {/* The shapes only stay in the bars' box; the value labels and hover boxes do not. */}
      <g clipPath={`url(#${clipId})`} data-part="bar-shapes">
        {segments.map((segment) => (
          <rect
            key={segment.key}
            x={segment.x + (segment.outline ? half : 0)}
            y={y + (segment.outline ? half : 0)}
            width={Math.max(0, segment.width - (segment.outline ? BORDER_WIDTH.thin : 0))}
            height={height - (segment.outline ? BORDER_WIDTH.thin : 0)}
            fill={segment.outline ? COLOR.bg.surface : segment.fill}
            stroke={segment.outline}
            strokeWidth={segment.outline ? BORDER_WIDTH.thin : undefined}
            data-part="segment"
          />
        ))}
        {lowSample ? <ChartHatch x={0} y={y} width={width} height={height} /> : null}
        {period === 'B' ? (
          <rect
            x={half}
            y={y + half}
            width={Math.max(0, width - BORDER_WIDTH.thin)}
            height={height - BORDER_WIDTH.thin}
            fill="none"
            stroke={DATAVIZ.period.compareInk}
            strokeWidth={BORDER_WIDTH.thin}
            data-part="compare-outline"
          />
        ) : null}
      </g>
      {segments.map((segment) => {
        const fits =
          segment.width >=
          (lowSample ? CHART_GEOMETRY.stackChipMinWidth : CHART_GEOMETRY.stackLabelMinWidth);
        if (!fits) return null;
        const light =
          !lowSample &&
          !segment.outline &&
          (period === 'A'
            ? inkFor(segment.fill) === 'light'
            : LIGHT_B_FILLS.includes(segment.fill));
        return (
          <SegmentLabel
            key={segment.key}
            x={segment.x + segment.width / 2}
            y={y + height / 2}
            text={formatShare(segment.share)}
            className={cn(
              'text-ak-label-s-strong',
              light ? 'fill-ak-text-on-action' : 'fill-ak-text-primary',
            )}
            chip={lowSample}
            lineHeight={TYPOGRAPHY.label.sStrong.lineHeight}
            // Figma: B's chips 14 high on the 18 bar (2 under its top), A's the 18 line box.
            chipHeight={period === 'B' ? B_CHIP_HEIGHT : undefined}
          />
        );
      })}
      {segments.map((segment) => (
        <ChartSegmentHoverTarget
          key={segment.key}
          x={segment.x}
          y={y}
          width={segment.width}
          height={height}
          value={`${period === 'A' ? '조회 A' : '비교 B'} · ${labelOf(segment.key)} ${formatShare(segment.share)}`}
        />
      ))}
    </g>
  );
}

interface CompareRowBarsProps {
  row: SequentialShareRow;
  bins: readonly CompareBin[];
  formatShare: (value: number) => string;
  labelOf: (key: string) => string;
}

/**
 * The A bar, the B bar 8 under it and, between them, a 1px compare-ink line from each inner
 * boundary of A to the same boundary of B (Figma "boundary"), so a shift reads as a slope. A line
 * whose two ends meet at the bar's start or end is left out, and so is a repeat; a period without
 * runs in the stage (an empty bar) gets no lines.
 */
function CompareRowBars({ row, bins, formatShare, labelOf }: CompareRowBarsProps) {
  // The bars are drawn in px (labels, the hatch, the lines between A and B), from the cell's width.
  const [ref, width] = useElementWidth<HTMLDivElement>();
  // useId may hold characters url(#…) does not take.
  const clipId = `ak-share-bars-${useId().replace(/[^\w-]/g, '')}`;
  const { compare } = row;
  const aY = 0;
  const bY = COMPARE_GEOMETRY.aHeight + COMPARE_GEOMETRY.gap;
  const total = (values: Readonly<Record<string, number>>) =>
    bins.reduce((sum, bin) => sum + (values[bin.key] ?? 0), 0);
  // A bar without runs (all 0) has no boundaries: every one would sit at 0 and fan out.
  const lines =
    compare && width > 0 && total(row.values) > 0 && total(compare.values) > 0
      ? (() => {
          const a = boundariesOf(row.values, bins, width);
          const b = boundariesOf(compare.values, bins, width);
          const seen = new Set<string>();
          return a.flatMap((ax, i) => {
            const bx = b[i];
            const edge = (ax <= 0 && bx <= 0) || (ax >= width && bx >= width);
            const id = `${ax.toFixed(1)}-${bx.toFixed(1)}`;
            if (edge || seen.has(id)) return [];
            seen.add(id);
            return [{ id, ax, bx }];
          });
        })()
      : [];
  return (
    <div ref={ref} className="w-full min-w-0">
      {width > 0 ? (
        <svg
          // 100%, not the measured px: a px width would hold the cell at its last width, so the
          // table could not narrow when the window does (it ran past the section, the page
          // scrolled sideways) and the bars stayed at the old width.
          width="100%"
          height={compare ? COMPARE_ROW_HEIGHT : COMPARE_GEOMETRY.aHeight}
          className="block overflow-visible"
          aria-hidden
        >
          {/* While the window is dragged narrower the svg shrinks at once but the shapes are
              drawn again only after the next measure: the bars and B's outline are clipped to
              the svg's box (100% wide), so for that moment they do not run over the runs-per-day
              column. Labels, the lines between A and B and the chips are not clipped. */}
          <defs>
            <clipPath id={clipId}>
              <rect x={0} y={0} width="100%" height="100%" />
            </clipPath>
          </defs>
          <CompareBar
            segments={segmentsOf(row.values, bins, width, 'A')}
            y={aY}
            height={COMPARE_GEOMETRY.aHeight}
            period="A"
            lowSample={row.lowSample}
            formatShare={formatShare}
            labelOf={labelOf}
            width={width}
            clipId={clipId}
          />
          {lines.map((line) => (
            <line
              key={line.id}
              x1={line.ax}
              y1={COMPARE_GEOMETRY.aHeight}
              x2={line.bx}
              y2={bY}
              stroke={DATAVIZ.period.compareInk}
              strokeWidth={BORDER_WIDTH.thin}
              data-part="boundary"
            />
          ))}
          {compare ? (
            <CompareBar
              segments={segmentsOf(compare.values, bins, width, 'B')}
              y={bY}
              height={COMPARE_GEOMETRY.bHeight}
              period="B"
              lowSample={compare.lowSample}
              formatShare={formatShare}
              labelOf={labelOf}
              width={width}
              clipId={clipId}
            />
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}

interface CompareShareTableProps {
  label: string;
  rows: readonly SequentialShareRow[];
  bins: readonly CompareBin[];
  formatShare: (value: number) => string;
  selectedRowKey?: string;
  describe: (values: Readonly<Record<string, number>>) => string;
  unit?: string;
}

/**
 * Figma 1451:11206 rows: the stage name (0–40), the A · B Period Chips (41, 16 each, at the
 * middle of their bars), the bars from 64 to 89 before the right edge, runs per day per period
 * right-aligned (A AK/Label/S-Strong, text/secondary when low-sample; B AK/Caption compare-text).
 */
function CompareShareTable({
  label,
  rows,
  bins,
  formatShare,
  selectedRowKey,
  describe,
  unit,
}: CompareShareTableProps) {
  const labelOf = (key: string) => bins.find((bin) => bin.key === key)?.label ?? key;
  return (
    <table className="w-full border-collapse" data-layout="compare">
      <caption className="sr-only">{label}</caption>
      <tbody>
        {rows.map((row, i) => {
          const isTotal = i === 0;
          const low = row.lowSample;
          const { compare } = row;
          // Figma: stages 18 apart; the overall row's divider 10 under its B bar, 7 over the next.
          const cell = cn(
            i === 1 ? 'pt-1.75' : i > 1 && 'pt-4.5',
            // Figma Plot 324: 2 under the last B bar.
            i === rows.length - 1 && 'pb-0.5',
            isTotal &&
              rows.length > 1 &&
              'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid pb-2.5',
          );
          const strong = isTotal || !low;
          return (
            <tr key={row.key}>
              <th
                scope="row"
                data-low-sample={low || undefined}
                className={cn(
                  // Figma: names in a 40 column, the chips at 41.
                  'w-10.25 min-w-10.25 pr-px text-left align-middle whitespace-nowrap',
                  strong ? 'text-ak-label-s-strong' : 'text-ak-body-s',
                  low ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
                  cell,
                )}
              >
                {row.label}
              </th>
              <td className={cn('w-5.75 min-w-5.75 align-top', cell)}>
                {/* Chips at the middle of their bars: A 4 down in its 24, B 1 down in its 18 (Figma
                    4 and 33, so 13 apart: Tailwind 3.25, no token). */}
                <div aria-hidden className="flex flex-col items-start gap-3.25 pt-ak-4">
                  <PeriodChip period="A" />
                  {compare ? <PeriodChip period="B" /> : null}
                </div>
              </td>
              <td className={cn('w-full align-top', cell)}>
                <div
                  data-selected={row.key === selectedRowKey || undefined}
                  className={cn(
                    row.key === selectedRowKey &&
                      'ring-(length:--ak-border-width-thick) ring-ak-border-selected',
                  )}
                >
                  <CompareRowBars
                    row={row}
                    bins={bins}
                    formatShare={formatShare}
                    labelOf={labelOf}
                  />
                </div>
                <span className="sr-only">
                  {`조회 A ${describe(row.values)}${low ? ', 표본 부족' : ''}`}
                  {compare
                    ? ` · 비교 B ${describe(compare.values)}${compare.lowSample ? ', 표본 부족' : ''}`
                    : ''}
                  {row.key === selectedRowKey ? ', 선택한 단계' : ''}
                </span>
              </td>
              <td
                className={cn(
                  // Figma: the bars end 89 before the right edge.
                  'w-22.25 min-w-22.25 text-right align-top text-ak-caption whitespace-nowrap',
                  cell,
                )}
              >
                {/* Values centered on their bars (Figma 12 and 41): 3 down, then 11 apart. The
                    3 is on the column, so each value's own box is its 18 line, centered. */}
                <div className="flex flex-col items-end gap-2.75 pt-0.75">
                  <span
                    data-period="A"
                    className={cn(
                      'text-ak-label-s-strong',
                      low ? 'text-ak-text-secondary' : 'text-ak-text-primary',
                    )}
                  >
                    {row.perDay == null ? MISSING : formatPerDay(row.perDay)}
                    <span className="sr-only">{` ${unit ?? ''} 조회 A`}</span>
                  </span>
                  {compare ? (
                    <span data-period="B" className="text-ak-viz-period-compare-text">
                      {compare.perDay == null ? MISSING : formatPerDay(compare.perDay)}
                      <span className="sr-only">{` ${unit ?? ''} 비교 B`}</span>
                    </span>
                  ) : null}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

interface SequentialShareBarChartProps {
  /** Accessible name of the chart (also the table caption), e.g. "입장 시 레벨". */
  label: string;
  /** Ordered bins, low to high: seq-teal 2·4·6 (3), 2·4·5·6 (4), 2–6 (5). */
  bins: readonly ShareBin[];
  /** Non-ordered bins after them (e.g. "다음 없음"), in viz/emphasis/muted. */
  extraBins?: readonly ShareBin[];
  /** Rows top to bottom; the first is the overall row ("전체") with a divider under it. */
  rows: readonly SequentialShareRow[];
  /** Line above the plot, e.g. "입장 시 레벨 · 입장 시점 기준 · 단계별 분포". */
  title?: string;
  /** Unit after the runs per day, "7.1런/일". */
  unit?: string;
  /** The stage picked elsewhere on the page gets a highlight outline (issue #12; 확인 필요). */
  selectedRowKey?: string;
  formatShare?: (value: number) => string;
  /**
   * Legend item for the hatched rows, last in the legend (Legend Item 291:114 rule; 던전 상세
   * 309:101 "표본 부족(30런 미만)"). Omit for none.
   */
  lowSampleLabel?: string;
  /**
   * Head over the right column, right of the legend (던전 상세 309:101): the column then shows the
   * number only ("7.1"), the unit being in the head.
   */
  columnHead?: ShareColumnHead;
  /** 'compact' (default) = the 326:1417 component; 'detail' = the 던전 상세 frame (310:421). */
  layout?: ShareBarLayout;
  /**
   * The bin's name before the share where the segment is wide enough, e.g. "101 이상 96%" (던전 상세
   * 310:421 · 310:493, 입장 시 레벨 · 방어구). Narrower segments show the share only.
   */
  labelBins?: boolean;
}

/**
 * Figma Chart / 구성 / 100% 누적 가로 막대 · 순차형 (326:1417): per stage, the share of each
 * ordered bin over the query period in one 100% bar (height 24, no radius, no gaps), seq-teal
 * light → dark = low → high (5 bins: seq-teal/2–6); non-ordered extras in viz/emphasis/muted.
 * Percent inside (AK/Caption, text/on-action on seq-teal 5–6), none under 32 wide (hover shows
 * it). Overall row first with a divider, runs per day on the right. Rows under 30 runs get the
 * hatch (Style=Subtle) with value chips and a text/tertiary name.
 */
export function SequentialShareBarChart({
  label,
  bins,
  extraBins = [],
  rows,
  title,
  unit = '런/일',
  selectedRowKey,
  formatShare = (value) => `${value}%`,
  lowSampleLabel,
  columnHead,
  layout = 'compact',
  labelBins = false,
}: SequentialShareBarChartProps) {
  const detail = layout === 'detail';
  const sequential = sequentialSeries('teal', bins);
  const config: ChartConfig = {
    ...Object.fromEntries(
      bins.map((bin) => [
        bin.key,
        bin.color ? { label: bin.label, color: bin.color, marker: 'bar' } : sequential[bin.key],
      ]),
    ),
    ...Object.fromEntries(
      extraBins.map((bin) => [
        bin.key,
        { label: bin.label, color: DATAVIZ.emphasis.muted, marker: 'bar' },
      ]),
    ),
  };
  const describeValues = (values: Readonly<Record<string, number>>) =>
    Object.entries(config)
      .map(([key, item]) => `${item.label} ${formatShare(values[key] ?? 0)}`)
      .join(', ');
  const describe = (row: SequentialShareRow) => describeValues(row.values);
  // Two periods when any row has its B bar (Figma 1451:11206); otherwise the one-period chart.
  const twoPeriods = rows.some((row) => row.compare);
  const compareBins: CompareBin[] = [
    ...bins.map((bin) => {
      const { color } = config[bin.key];
      return { ...bin, color, compareColor: compareColorOf(color) };
    }),
    ...extraBins.map((bin) => ({
      ...bin,
      color: COLOR.bg.surface,
      compareColor: COLOR.bg.surface,
      extra: true,
    })),
  ];
  const extraKeys = new Set(extraBins.map((bin) => bin.key));
  return (
    <ChartContainer
      config={config}
      label={label}
      className={cn('flex flex-col', detail ? 'gap-ak-12' : 'gap-ak-16')}
    >
      <div className="flex items-end justify-between gap-ak-16">
        <div className="flex flex-wrap gap-x-ak-16 gap-y-ak-8">
          {Object.entries(config).map(([key, item]) =>
            twoPeriods && extraKeys.has(key) ? (
              // Figma 312:635 다음 없음: bg/surface with a 1px seq-teal-4 outline (no Marker fill
              // for it), 10 square in the 12 marker frame like Marker Shape=Bar.
              <span
                key={key}
                className="inline-flex items-center gap-ak-6 text-ak-body-s whitespace-nowrap text-ak-text-secondary"
              >
                <span aria-hidden className="flex size-ak-12 items-center justify-center">
                  <span className="size-2.5 rounded-xs border-(length:--ak-border-width-thin) border-ak-viz-seq-teal-4 bg-ak-bg-surface" />
                </span>
                {item.label}
              </span>
            ) : (
              <LegendItem
                key={key}
                label={item.label}
                shape="bar"
                markerClassName={vizTextClass(item.color)}
              />
            ),
          )}
          {lowSampleLabel ? (
            <LegendItem
              label={lowSampleLabel}
              shape="bar"
              fill="hatch"
              // Figma 1451:11100 · 310:421: the swatch in viz/axis/label (#456565), not a series
              // color, as on the 몬스터 준비 상태 legend (#85).
              markerClassName="text-ak-viz-axis-label"
            />
          ) : null}
        </div>
        {columnHead ? (
          <div
            aria-hidden
            className="flex shrink-0 flex-col items-end gap-ak-2 text-right text-ak-caption whitespace-nowrap text-ak-text-secondary"
          >
            <span className="text-ak-label-s-strong">{columnHead.title}</span>
            <span>{columnHead.unit}</span>
          </div>
        ) : null}
      </div>
      {title && <p className="text-ak-label-s-strong text-ak-text-primary">{title}</p>}
      {rows.length === 0 ? <EmptyState height={BAR_HEIGHT * 5} /> : null}
      {rows.length > 0 && twoPeriods ? (
        <CompareShareTable
          label={label}
          rows={rows}
          bins={compareBins}
          formatShare={formatShare}
          selectedRowKey={selectedRowKey}
          describe={describeValues}
          unit={columnHead?.unit ?? unit}
        />
      ) : null}
      {rows.length === 0 || twoPeriods ? null : (
        <table className="w-full border-collapse">
          <caption className="sr-only">{label}</caption>
          <tbody>
            {rows.map((row, i) => {
              const isTotal = i === 0;
              const low = row.lowSample;
              const isLast = i === rows.length - 1;
              const cell = detail
                ? cn(
                    // Figma 310:421: divider 6 under the overall bar and 7 over the first stage
                    // (Tailwind 1.75, no token), stage bars 10 apart (8 + 2), 10 under the last.
                    i === 1 ? 'pt-1.75' : i > 1 && 'pt-ak-8',
                    i >= 1 && !isLast && 'pb-ak-2',
                    i >= 1 && isLast && 'pb-2.5',
                    isTotal &&
                      rows.length > 1 &&
                      'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid pb-ak-6',
                  )
                : cn(
                    // Figma 326:1417: bars 10 apart (pitch 34) = space/8 above + space/2 below each
                    // stage row but the last. The overall row's divider sits in 4 + 1 + 4 (Figma
                    // 4.5 + 1 + 4.5, half pixels), so that one step is 33.
                    i === 1 ? 'pt-ak-4' : i > 1 && 'pt-ak-8',
                    i >= 1 && !isLast && 'pb-ak-2',
                    isTotal &&
                      rows.length > 1 &&
                      'border-b-(length:--ak-border-width-thin) border-ak-viz-axis-grid pb-ak-4',
                  );
              // Detail (310:421): the overall row and stages with enough runs in AK/Label/S-Strong,
              // low-sample stages in AK/Body/S text/tertiary.
              const strong = isTotal || (detail && !low);
              return (
                <tr key={row.key}>
                  <th
                    scope="row"
                    data-low-sample={low || undefined}
                    className={cn(
                      'text-left whitespace-nowrap',
                      // Detail: bars start 64 from the left (Figma), names in that column.
                      detail ? 'w-16 min-w-16' : 'pr-ak-32',
                      strong ? 'text-ak-label-s-strong' : 'text-ak-body-s',
                      low ? 'text-ak-text-tertiary' : 'text-ak-text-primary',
                      cell,
                    )}
                  >
                    {row.label}
                  </th>
                  <td className={cn('w-full', cell)}>
                    <div
                      aria-hidden
                      data-selected={row.key === selectedRowKey || undefined}
                      className={cn(
                        row.key === selectedRowKey &&
                          // A ring (box-shadow) rather than an outline: ChartContainer hides
                          // descendant outlines (**:outline-hidden) for its own focus ring.
                          'ring-(length:--ak-border-width-thick) ring-ak-border-selected',
                      )}
                    >
                      <ShareBar
                        row={row}
                        lowSample={low}
                        config={config}
                        formatShare={formatShare}
                        detail={detail}
                        labelBins={labelBins}
                      />
                    </div>
                    <span className="sr-only">
                      {describe(row)}
                      {row.key === selectedRowKey ? ', 선택한 단계' : ''}
                      {low ? ', 표본 부족' : ''}
                    </span>
                  </td>
                  <td
                    className={cn(
                      'text-right text-ak-caption whitespace-nowrap text-ak-text-secondary',
                      // Detail: the bar ends 89 before the right edge (Figma 700 of 789).
                      detail ? 'w-22.25 min-w-22.25' : 'pl-ak-32',
                      cell,
                    )}
                  >
                    {row.perDay == null
                      ? MISSING
                      : `${formatPerDay(row.perDay)}${columnHead ? '' : unit}`}
                    {columnHead ? <span className="sr-only">{columnHead.unit}</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </ChartContainer>
  );
}
