'use client';

import { useState } from 'react';
import { LabelList, Line, LineChart, ReferenceArea, XAxis, type DotItemDotProps } from 'recharts';

import { cn } from '@/lib/utils';
import { DATAVIZ, OPACITY, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  isLowSample,
  readNumber,
  type ChartConfig,
} from '../parts/chart-config';
import { ChartContainer } from '../parts/chart-container';
import { ChartDot } from '../parts/chart-dot';
import { ChartTooltip, MISSING } from '../parts/tooltip';
import { ChartYAxis } from '../parts/y-axis';
import { ChartAnnouncer, ChartLiveRegion } from './chart-announcer';
import { rateScale, tickDecimals } from './dot-line-scale';
import { formatFixed } from '../distribution/scale';

/** One ordered category (stage): `count` of `total` runs, drawn as count / total. */
export interface StageRateDatum {
  stage: string;
  count: number;
  total: number;
}

/** Plot height (Figma 326:1120, 700×240, stage and denominator rows included). */
const PLOT_HEIGHT = 240;
/** Figma: stage label 8 below the axis (20 tall), denominator row right under it. */
const STAGE_ROW = 20;
const X_AXIS_HEIGHT = CHART_GEOMETRY.tickGap + STAGE_ROW + TYPOGRAPHY.caption.lineHeight;
/** Value label line box ends 4 above the 12 marker frame: 6 + 4 above the point. */
const VALUE_LABEL_OFFSET = 6 + CHART_GEOMETRY.barLabelGap + CHART_GEOMETRY.captionHalfLine;
/** Axis step in percent when the caller fixes the top with `max` (Figma 0–25% by 5). */
const STEP = 5;
/**
 * margin.top when 100% cut the headroom: the highest point can sit at the top, so the value
 * label's line box (its center VALUE_LABEL_OFFSET above the point) needs the room.
 */
const CAPPED_MARGIN_TOP = VALUE_LABEL_OFFSET + CHART_GEOMETRY.captionHalfLine;

const formatRateDefault = (value: number) => `${value.toFixed(1)}%`;

/**
 * A stage's rate, null without runs (total 0): no point, no value label and no line segment to
 * it, only the stage and "0/0런" under the axis (analysis dungeon.js deathLine: rate == null).
 */
type ChartRow = StageRateDatum & { rate: number | null };

interface StageTickProps {
  rows: readonly ChartRow[];
  unit: string;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
}

/**
 * Two-line x label: the stage (AK/Caption axis label) and "count/total unit" below it. Line
 * boxes are centered like the parts' ChartAxisTick (captionHalfLine).
 */
function StageTick({ rows, unit, x, y, index = 0 }: StageTickProps) {
  const row = rows[index];
  if (x == null || y == null || !row) return null;
  const top = Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <g>
      <text
        x={x}
        y={top}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-viz-axis-label text-ak-caption"
      >
        {row.stage}
      </text>
      <text
        x={x}
        y={top + STAGE_ROW}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ak-text-secondary text-ak-caption"
      >
        {`${row.count.toLocaleString('ko-KR')}/${row.total.toLocaleString('ko-KR')}${unit}`}
      </text>
    </g>
  );
}

interface ValueLabelProps {
  rows: readonly ChartRow[];
  formatRate: (value: number) => string;
  // Filled in by recharts when it clones the label element.
  x?: number | string;
  y?: number | string;
  index?: number;
}

/**
 * Value above each point: AK/Label/S-Strong text/primary; text/tertiary when low-sample (Figma
 * 298:954, a weakened low-sample mark: contrast exception, 01.7).
 */
function ValueLabel({ x, y, index = 0, rows, formatRate }: ValueLabelProps) {
  const row = rows[index];
  if (x == null || y == null || !row || row.rate == null) return null;
  return (
    <text
      x={x}
      y={Number(y) - VALUE_LABEL_OFFSET}
      textAnchor="middle"
      dominantBaseline="central"
      className={cn(
        'text-ak-label-s-strong',
        isLowSample(row.total) ? 'fill-ak-text-tertiary' : 'fill-ak-text-primary',
      )}
    >
      {formatRate(row.rate)}
    </text>
  );
}

interface DotLineChartProps {
  /** Accessible name of the chart, e.g. "단계별 사망 경험 비율". */
  label: string;
  data: readonly StageRateDatum[];
  /** Series name in the tooltip. */
  metricLabel?: string;
  /** Unit after the denominator, "43/337런" (runs with a death / all runs of the stage). */
  unit?: string;
  /** Top of the value axis in percent (steps of 5). Default: rounded up with room for labels. */
  max?: number;
  defaultTooltipIndex?: number;
  /**
   * A stage marked by a 64-wide viz/emphasis/selection column behind its point (던전 상세 309:101 map
   * stage band 1043:15862: the stage the location maps beside the chart show).
   */
  highlightStage?: string;
  /**
   * Height of the chart with its stage labels: 240 (default, 326:1120) or 300 on 던전 상세
   * (309:101 Plot 313:441, beside the maps).
   */
  plotHeight?: number;
}

/** Figma 1043:15862: 64 wide, from the top grid line to the baseline. */
const HIGHLIGHT_WIDTH = SPACE['64'];

interface StageBandProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
}

/** The band centered in its stage's slot (ReferenceArea gives the whole slot). */
function StageBand({ x = 0, y = 0, width = 0, height = 0 }: StageBandProps) {
  const center = Number(x) + Number(width) / 2;
  return (
    <rect
      x={center - HIGHLIGHT_WIDTH / 2}
      y={Number(y)}
      width={HIGHLIGHT_WIDTH}
      height={Number(height)}
      fill={DATAVIZ.emphasis.selection}
    />
  );
}

/**
 * Figma Chart / 추이 / 점 선 그래프(값 라벨) (326:1120): a rate over ordered stages (≤8). One
 * 2.5 viz/period/current line with circle markers, the value above each point, the stage and
 * its denominator under the axis. A stage with fewer than 30 runs gets a hollow marker, its value
 * in text/tertiary, and the line segments touching it fade to opacity/low-sample (Figma
 * 964:9163: same color at 40%).
 */
export function DotLineChart({
  label,
  data,
  metricLabel = '사망 경험 비율',
  unit = '런',
  max,
  defaultTooltipIndex,
  highlightStage,
  plotHeight = PLOT_HEIGHT,
}: DotLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const rows: ChartRow[] = data.map((datum) => ({
    ...datum,
    rate: datum.total > 0 ? (datum.count / datum.total) * 100 : null,
  }));
  // A fixed `max` keeps the 5% step; otherwise the hub's scale (rateScale: max × 1.15 rounded
  // to a nice top, at most 100%).
  const scale = rateScale(Math.max(0, ...rows.map((row) => row.rate ?? 0)));
  const top = max ?? scale.top;
  const ticks =
    max === undefined
      ? scale.ticks
      : Array.from({ length: Math.floor(max / STEP) + 1 }, (_, i) => i * STEP);
  const tickDigits = max === undefined ? tickDecimals(scale.step) : 0;
  const margin =
    max === undefined && scale.capped
      ? { ...CHART_GEOMETRY.margin, top: CAPPED_MARGIN_TOP }
      : CHART_GEOMETRY.margin;
  // Segments touching a low-sample stage: one two-point overlay line each.
  const lowSegments = rows.flatMap((row, i) =>
    i > 0 &&
    row.rate != null &&
    rows[i - 1].rate != null &&
    (isLowSample(row.total) || isLowSample(rows[i - 1].total))
      ? [i]
      : [],
  );
  // The full-strength line skips every segment touching a low-sample stage (null breaks it),
  // so the faded overlays are not drawn over it.
  const chartRows = rows.map((row, i) => ({
    ...row,
    solid: row.rate == null || isLowSample(row.total) ? null : row.rate,
    ...Object.fromEntries(
      lowSegments.flatMap((end) => (i === end || i === end - 1 ? [[`low${end}`, row.rate]] : [])),
    ),
  }));
  const config: ChartConfig = {
    rate: { label: metricLabel, color: DATAVIZ.period.current, marker: 'circle' },
  };
  const describeRow = (row: ChartRow) =>
    `${row.stage} ${metricLabel} ${row.rate == null ? MISSING : formatRateDefault(row.rate)} · ${row.count}/${row.total}${unit}`;
  const renderDot = ({ cx, cy, payload, index }: DotItemDotProps) =>
    readNumber(payload, 'rate') == null ? (
      <g key={index} />
    ) : (
      <ChartDot
        key={index}
        cx={cx}
        cy={cy}
        color={DATAVIZ.period.current}
        sampleSize={readNumber(payload, 'total')}
      />
    );
  return (
    <ChartContainer config={config} label={label}>
      {rows.length === 0 ? (
        <EmptyState height={plotHeight} />
      ) : (
        <LineChart responsive width="100%" height={plotHeight} data={chartRows} margin={margin}>
          <ChartYAxis ticks={ticks} formatValue={(value) => `${formatFixed(value, tickDigits)}%`} />
          {/* Points sit in the middle of equal stage bands (Figma 124 for the first at 700). */}
          <XAxis
            dataKey="stage"
            scale="band"
            height={X_AXIS_HEIGHT}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={CHART_GEOMETRY.tickGap}
            interval={0}
            tick={<StageTick rows={rows} unit={unit} />}
          />
          {highlightStage !== undefined && rows.some((row) => row.stage === highlightStage) ? (
            <ReferenceArea
              x1={highlightStage}
              x2={highlightStage}
              y1={0}
              y2={top}
              shape={<StageBand />}
              ifOverflow="hidden"
            />
          ) : null}
          <Line
            dataKey="solid"
            stroke={DATAVIZ.period.current}
            strokeWidth={STROKE.chartLine}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={false}
            tooltipType="none"
            {...NO_ANIMATION}
          />
          {lowSegments.map((end) => (
            <Line
              key={end}
              dataKey={`low${end}`}
              stroke={DATAVIZ.period.current}
              strokeOpacity={OPACITY.lowSample}
              strokeWidth={STROKE.chartLine}
              strokeLinejoin="round"
              strokeLinecap="round"
              dot={false}
              activeDot={false}
              tooltipType="none"
              {...NO_ANIMATION}
            />
          ))}
          {/* Dots and value labels on top of the dimmed segments; carries the tooltip row. */}
          <Line dataKey="rate" stroke="none" dot={renderDot} activeDot={false} {...NO_ANIMATION}>
            <LabelList
              dataKey="rate"
              content={<ValueLabel rows={rows} formatRate={formatRateDefault} />}
            />
          </Line>
          <ChartTooltip
            cursor={false}
            defaultIndex={defaultTooltipIndex}
            formatTitle={(stage) => String(stage)}
            formatValue={(value, _key, datum) =>
              `${formatRateDefault(value)} · ${readNumber(datum, 'count') ?? 0}/${readNumber(datum, 'total') ?? 0}${unit}`
            }
          />
          <ChartAnnouncer
            describe={(stage) => {
              const row = rows.find((item) => item.stage === stage);
              return row ? describeRow(row) : '';
            }}
            onAnnounce={setAnnouncement}
          />
        </LineChart>
      )}
      <ChartLiveRegion text={announcement} />
    </ChartContainer>
  );
}
