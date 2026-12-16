'use client';

import { useId } from 'react';

import {
  CHART_GEOMETRY,
  LOW_SAMPLE_MIN,
  formatCount,
} from '@/components/charts/parts/chart-config';
import { labelBox, shiftLeft, shiftRight } from '@/components/charts/parts/label-collision';
import { useMarkTooltip } from '@/components/charts/parts/mark-tooltip';
import {
  ChartTooltipContent,
  MISSING,
  type ChartTooltipRow,
} from '@/components/charts/parts/tooltip';
import { estimateLabelWidth } from '@/components/charts/parts/stack-segment';
import { LegendItem } from '@/components/display/legend-item';
import { InfoTriggerHint } from '@/components/feedback/info-trigger-hint';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, OPACITY, RADIUS, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';
import { useElementWidth } from '@/hooks/use-element-width';

import { niceStep } from './scale';

/** Comparison group spread for one metric. */
export interface RangeDotRange {
  min: number;
  mean: number;
  max: number;
}

/** One metric row: its own scale, the comparison range and the selected monster's value. */
export interface RangeDotRow {
  key: string;
  /** AK/Label/S-Strong, e.g. "교전 수(일평균)". */
  label: string;
  /** null when this monster has no value for the metric: "–" and no band (monster.js m2). */
  value: number | null;
  /** null when there is no comparison group (no band, no difference). */
  range: RangeDotRange | null;
  /**
   * The selected monster has under 30 encounters: the dot is faded (opacity/low-sample) and
   * the legend says so.
   */
  lowSample?: boolean;
  /** Value text, e.g. 95.7 → "95.7회/일". Default thousands separators. */
  formatValue?: (value: number) => string;
  /**
   * Mean, min and max text with the unit ("평균 23.7회/일", "최소 4.7회/일"; level has none).
   * Default thousands separators.
   */
  formatScale?: (value: number) => string;
}

interface RangeDotProps {
  /** Accessible name of the chart (role="figure"). */
  label: string;
  rows: readonly RangeDotRow[];
  /**
   * Legend name of the dot. On the monster screen it names the place the values come from
   * (Figma 314:733 "이 몬스터 · 숲 5단계"). Default "이 몬스터".
   */
  selfLabel?: string;
  /** Icon-only Info Trigger · Hint after the dot's legend item (Figma 1073:17545 '기준 장소'). */
  selfHint?: string;
  /** Head over the value column, right-aligned (Figma 1043:13717 "이 몬스터 · 평균 대비"). */
  valueHeading?: string;
  className?: string;
}

// Figma 326:1762 Plot 360: rows every 74 (the last one 64 high). In a row the mean label is on
// top (0–18), the mean tick 2×24 at y 20, the band 16 high at y 24, the dot 12 across centered
// at y 32 and the min/max labels at y 44 (18 line box, centered like ChartAxisTick).
const ROW_PITCH = 74;
const ROW_HEIGHT = 64;
const MEAN_LABEL_MIDDLE = CHART_GEOMETRY.captionHalfLine;
const BAND_TOP = 24;
const BAND_HEIGHT = 16;
const BAND_CENTER = BAND_TOP + BAND_HEIGHT / 2;
const TICK_OVERHANG = SPACE['4'];
const TICK_WIDTH = 2;
/** Dot 12 across: radius 5 + 2 bg/surface ring (stroke centered on r 5). */
const DOT_RADIUS = 5;
const DOT_RING = 2;
const SCALE_LABEL_MIDDLE = BAND_TOP + BAND_HEIGHT + SPACE['4'] + CHART_GEOMETRY.captionHalfLine;
/** Space kept between the min and max labels when the band is too short for both (#89). */
const SCALE_LABEL_CLEAR = SPACE['8'];

/**
 * x shifts (px) of the min and max labels: none while they fit under the band (Figma). When the
 * band is too short for both, the min label moves left of the max one; if that would take it
 * past the plot's left edge, it stops there and the max label moves right instead, at most to
 * the plot's right edge (the value column is next to it). With no room at all they may touch.
 */
export function scaleLabelShifts(
  plotWidth: number,
  minX: number,
  maxX: number,
  minText: string,
  maxText: string,
): { min: number; max: number } {
  const height = CHART_GEOMETRY.captionHalfLine * 2;
  const size = TYPOGRAPHY.caption.fontSize;
  const minBox = labelBox(minX, 0, estimateLabelWidth(minText, size), height, 'start');
  const maxBox = labelBox(maxX, 0, estimateLabelWidth(maxText, size), height, 'end');
  const left = shiftLeft(minBox, maxBox, SCALE_LABEL_CLEAR);
  if (left === 0 || plotWidth <= 0) return { min: 0, max: 0 };
  const min = Math.max(left, -minBox.left) || 0;
  const moved = { ...minBox, left: minBox.left + min, right: minBox.right + min };
  const room = Math.max(0, plotWidth - maxBox.right);
  return { min, max: Math.min(shiftRight(maxBox, moved, SCALE_LABEL_CLEAR), room) };
}

/** Steps the row's scale is rounded to (see rowScale). */
const SCALE_STEPS = 3;

function percentAt(value: number, lo: number, hi: number): number {
  return hi === lo ? 50 : ((value - lo) / (hi - lo)) * 100;
}

/**
 * Row scale. Figma 326:1762 starts each row at a round number at or below the smaller of the
 * range min and the value, and ends it at the range max, or at a round number past the value
 * when the value is out of range (4.7–57 with 95.7 → 0–100, 73.7–100 → 50–100, 134–252 → 100–252).
 * The round step is 1 · 2 · 2.5 · 5 × 10ⁿ for 3 steps of the larger end. The axis range follows
 * Figma; the analysis js (0 to max × 1.05) differs (a matter of shape).
 */
function rowScale(value: number, range: RangeDotRange): { lo: number; hi: number } {
  const step = niceStep(Math.max(Math.abs(range.max), Math.abs(value)), SCALE_STEPS);
  const lo = Math.floor(Math.min(range.min, value) / step) * step;
  const hi = value > range.max ? Math.ceil(value / step) * step : range.max;
  return { lo, hi };
}

/**
 * "평균보다 ▲304%" / "▼25%" / "0%", rounded (monster.js m2); arrows in text/secondary, no
 * direction color (Figma). A mean of 0 has no ratio: "–".
 */
function differenceText(value: number, mean: number): string {
  if (mean === 0) return '평균보다 –';
  const diff = Math.round(((value - mean) / Math.abs(mean)) * 100);
  const arrow = diff > 0 ? '▲' : '▼';
  return `평균보다 ${diff === 0 ? '' : arrow}${formatCount(Math.abs(diff))}%`;
}

/**
 * A row's tooltip (Figma Tooltip Type=Data): the metric, then this monster's value (with
 * "표본 부족" under 30 encounters) and the comparison group's mean and range, each with the
 * chart's own mark, as the row writes them.
 */
function RowTooltip({ row, selfLabel }: { row: RangeDotRow; selfLabel: string }) {
  const format = row.formatValue ?? formatCount;
  const formatScale = row.formatScale ?? formatCount;
  const { range, value } = row;
  const rows: ChartTooltipRow[] = [
    {
      key: 'self',
      label: selfLabel,
      value: `${value == null ? MISSING : format(value)}${row.lowSample ? ' · 표본 부족' : ''}`,
      color: DATAVIZ.emphasis.value,
      marker: 'circle',
    },
  ];
  if (range) {
    rows.push(
      {
        key: 'mean',
        label: '비교 대상 평균',
        value: formatScale(range.mean),
        color: DATAVIZ.emphasis.reference,
        marker: 'tick',
      },
      {
        key: 'range',
        label: '비교 대상 최소–최대',
        value: `${formatScale(range.min)} – ${formatScale(range.max)}`,
        color: DATAVIZ.emphasis.band,
        marker: 'bar',
      },
    );
  }
  return <ChartTooltipContent title={row.label} rows={rows} />;
}

function RowPlot({ row, height }: { row: RangeDotRow; height: number }) {
  const clipId = `range-band-${useId().replace(/[^\w-]/g, '')}`;
  const [plotRef, plotWidth] = useElementWidth<SVGSVGElement>();
  const format = row.formatValue ?? formatCount;
  const formatScale = row.formatScale ?? formatCount;
  const { range, value } = row;
  if (!range || value == null) {
    return (
      <svg height={height} className="min-w-0 flex-1 overflow-visible">
        <text
          x={0}
          y={BAND_CENTER}
          dominantBaseline="central"
          className="fill-ak-text-secondary text-ak-caption"
        >
          비교할 값 없음
        </text>
      </svg>
    );
  }
  const { lo, hi } = rowScale(value, range);
  const minAt = percentAt(range.min, lo, hi);
  const maxAt = percentAt(range.max, lo, hi);
  const meanAt = `${percentAt(range.mean, lo, hi)}%`;
  const valueAt = `${percentAt(value, lo, hi)}%`;
  const minText = `최소 ${formatScale(range.min)}`;
  const maxText = `최대 ${formatScale(range.max)}`;
  const shifts = scaleLabelShifts(
    plotWidth,
    (minAt / 100) * plotWidth,
    (maxAt / 100) * plotWidth,
    minText,
    maxText,
  );
  const summary = `비교 대상 최소 ${formatScale(range.min)}, 평균 ${formatScale(range.mean)}, 최대 ${formatScale(range.max)}, 이 몬스터 ${format(value)}`;
  return (
    <svg
      ref={plotRef}
      height={height}
      role="img"
      aria-label={summary}
      className="min-w-0 flex-1 overflow-visible"
    >
      {/* Figma strokes the band inside (360×16 overall): a 2× stroke clipped to the band leaves
          1px inside, so the outer edge stays 360×16 with radius 4. */}
      <defs>
        <clipPath id={clipId}>
          <rect
            x={`${minAt}%`}
            y={BAND_TOP}
            width={`${maxAt - minAt}%`}
            height={BAND_HEIGHT}
            rx={RADIUS.sm}
          />
        </clipPath>
      </defs>
      <rect
        x={`${minAt}%`}
        y={BAND_TOP}
        width={`${maxAt - minAt}%`}
        height={BAND_HEIGHT}
        rx={RADIUS.sm}
        fill={DATAVIZ.emphasis.band}
        stroke={COLOR.border.subtle}
        strokeWidth={BORDER_WIDTH.thin * 2}
        clipPath={`url(#${clipId})`}
        data-part="band"
      />
      <line
        x1={meanAt}
        x2={meanAt}
        y1={BAND_TOP - TICK_OVERHANG}
        y2={BAND_TOP + BAND_HEIGHT + TICK_OVERHANG}
        stroke={DATAVIZ.emphasis.reference}
        strokeWidth={TICK_WIDTH}
        data-part="mean"
      />
      <circle
        cx={valueAt}
        cy={BAND_CENTER}
        r={DOT_RADIUS}
        fill={DATAVIZ.emphasis.value}
        stroke={COLOR.bg.surface}
        strokeWidth={DOT_RING}
        opacity={row.lowSample ? OPACITY.lowSample : undefined}
        data-part="dot"
      />
      <g className="fill-ak-text-secondary text-ak-caption">
        <text x={meanAt} y={MEAN_LABEL_MIDDLE} textAnchor="middle" dominantBaseline="central">
          평균 {formatScale(range.mean)}
        </text>
        <text x={`${minAt}%`} dx={shifts.min} y={SCALE_LABEL_MIDDLE} dominantBaseline="central">
          {minText}
        </text>
        <text
          x={`${maxAt}%`}
          dx={shifts.max}
          y={SCALE_LABEL_MIDDLE}
          textAnchor="end"
          dominantBaseline="central"
        >
          {maxText}
        </text>
      </g>
    </svg>
  );
}

/**
 * Figma Chart / 분포와 비교 / 범위 점 그래프 (326:1762): per metric, where this monster sits in
 * its comparison group. Each row has its own scale: band = group min–max, tick = group mean
 * (labelled above it), dot = this monster (outside the band when out of range, faded under 30
 * encounters). The value and the difference from the mean are written on the right.
 */
export function RangeDot({
  label,
  rows,
  selfLabel = '이 몬스터',
  selfHint,
  valueHeading,
  className,
}: RangeDotProps) {
  const tip = useMarkTooltip(rows.length, (i) => (
    <RowTooltip row={rows[i]} selfLabel={selfLabel} />
  ));
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={ROW_HEIGHT} />
      </div>
    );
  }
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn(
        'relative flex w-full flex-col gap-ak-16 rounded-md font-sans outline-hidden focus-visible:shadow-ak-focus-ring',
        className,
      )}
      {...tip.rootProps}
    >
      {/* Figma 오타 판단: the legend shows a dashed mean (Dash) but the mark is a solid tick; the
          Marker's Tick (the reference swatch for range charts) matches the mark. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="비교 대상 최소–최대" markerClassName="text-ak-viz-emphasis-band" />
        <LegendItem label="비교 대상 평균" shape="tick" />
        {/* Figma 1043:13700: the dot's item and its hint, 4 apart. */}
        <span className="flex items-center gap-ak-4">
          <LegendItem label={selfLabel} shape="circle" />
          {selfHint && <InfoTriggerHint label="기준 장소" hint={selfHint} iconOnly />}
        </span>
        {/* Legend Item rule: a chart with a faded mark ends its legend with the low-sample item. */}
        {rows.some((row) => row.lowSample) && (
          <LegendItem
            label={`표본 부족(교전 ${LOW_SAMPLE_MIN}회 미만)`}
            shape="circle"
            markerClassName="opacity-(--ak-opacity-low-sample)"
          />
        )}
      </div>
      {valueHeading && (
        <span className="self-end text-ak-label-xs-strong text-ak-text-secondary">
          {valueHeading}
        </span>
      )}
      <ul>
        {rows.map((row, i) => {
          const difference =
            row.range && row.value != null ? differenceText(row.value, row.range.mean) : null;
          const height = i === rows.length - 1 ? ROW_HEIGHT : ROW_PITCH;
          return (
            // Hover target: the whole row (name, plot and value).
            <li key={row.key} data-row={row.key} className="flex items-start" {...tip.markProps(i)}>
              {/* Name centered on the band (y 32 of the 64 row). Columns 170: no token. */}
              <span className="flex h-ak-64 w-42.5 shrink-0 items-center pr-ak-8 text-ak-label-s-strong text-ak-text-primary">
                {row.label}
              </span>
              <RowPlot row={row} height={height} />
              {/* Value 20 line centered on the band (y 22), difference 2 under it (y 44). */}
              <span className="flex w-42.5 shrink-0 flex-col items-end gap-ak-2 pt-ak-20 text-right">
                <span className="pt-ak-2 text-ak-label-m-strong text-ak-text-primary">
                  {row.value == null ? '–' : (row.formatValue ?? formatCount)(row.value)}
                </span>
                {difference && (
                  <span className="text-ak-caption text-ak-text-secondary">{difference}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {tip.tooltip}
    </div>
  );
}
