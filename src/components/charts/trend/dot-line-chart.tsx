'use client';

import { useState } from 'react';
import { LabelList, Line, LineChart, ReferenceArea, XAxis, type DotItemDotProps } from 'recharts';

import { cn } from '@/lib/utils';
import { DATAVIZ, OPACITY, RADIUS, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import {
  CHART_GEOMETRY,
  NO_ANIMATION,
  isLowSample,
  readNumber,
  type ChartConfig,
  COMPARE_LINE,
} from '../parts/chart-config';
import { ChartAxisTick } from '../parts/chart-axis-tick';
import { ChartContainer } from '../parts/chart-container';
import { ChartDot, periodDot } from '../parts/chart-dot';
import { labelBox, shiftRight } from '../parts/label-collision';
import { estimateLabelWidth } from '../parts/stack-segment';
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
type ChartRow = StageRateDatum & {
  rate: number | null;
  /** The same stage over the compare period B (with `compareData`). */
  compare?: StageRateDatum;
  compareRate?: number | null;
};

interface StageTickProps {
  rows: readonly ChartRow[];
  unit: string;
  highlightStage?: string;
  /** The two-period labels (Figma 1451:11967) instead of one denominator. */
  twoPeriods?: boolean;
  // Filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
}

/**
 * Two-line x label: the stage (AK/Caption axis label) and "count/total unit" below it. Line
 * boxes are centered like the parts' ChartAxisTick (captionHalfLine).
 */
function StageTick({ rows, unit, x, y, index = 0, highlightStage, twoPeriods }: StageTickProps) {
  const row = rows[index];
  if (x == null || y == null || !row) return null;
  const top = Number(y) + CHART_GEOMETRY.captionHalfLine;
  if (twoPeriods) {
    // Figma 1451:11967: the stage (AK/Body/S axis label, AK/Label/S-Strong text/primary for the
    // map's stage) 8 under the axis, then "A 1/3런" (text/primary) and "B 2/8런" (compare-text).
    const picked = row.stage === highlightStage;
    const stageY = Number(y) + TYPOGRAPHY.body.s.lineHeight / 2;
    const aY =
      Number(y) + TYPOGRAPHY.body.s.lineHeight + SPACE['2'] + CHART_GEOMETRY.captionHalfLine;
    const count = (datum: StageRateDatum) =>
      `${datum.count.toLocaleString('ko-KR')}/${datum.total.toLocaleString('ko-KR')}${unit}`;
    return (
      <g data-part="stage-tick">
        <text
          x={x}
          y={stageY}
          textAnchor="middle"
          dominantBaseline="central"
          className={
            picked
              ? 'fill-ak-text-primary text-ak-label-s-strong'
              : 'fill-ak-viz-axis-label text-ak-body-s'
          }
        >
          {row.stage}
        </text>
        <text
          x={x}
          y={aY}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-text-primary text-ak-caption"
        >
          {`A ${count(row)}`}
        </text>
        {row.compare ? (
          <text
            x={x}
            y={aY + TYPOGRAPHY.caption.lineHeight + SPACE['2']}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-ak-viz-period-compare-text text-ak-caption"
          >
            {`B ${count(row.compare)}`}
          </text>
        ) : null}
      </g>
    );
  }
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

interface PeriodValueLabelProps {
  rows: readonly ChartRow[];
  period: 'A' | 'B';
  formatRate: (value: number) => string;
  /** A rate this close to 0 (share of the axis top) puts a lower label right of its point. */
  nearZero: number;
  /** px per percent of the value axis, to find the other period's label (collisions, #89). */
  pxPerUnit: number;
  x?: number | string;
  y?: number | string;
  index?: number;
}

/** Label 21 under a point (Figma 9.4%: point 365, label 386) or 18 right of it on the axis. */
const UNDER_OFFSET = SPACE['20'] + 1;
const RIGHT_OFFSET = SPACE['16'] + SPACE['2'];
/** A label right of its point keeps this far from the other period's label above (#89). */
const RIGHT_LABEL_CLEAR = SPACE['4'];

/**
 * Value of each period at its point (Figma 1451:11967): A in AK/Label/S-Strong
 * viz/period/current, B in AK/Caption compare-text. The higher of the two points has its label
 * above it, the lower one under it, or right of it when it sits on the axis (0.0%).
 */
function PeriodValueLabel({
  rows,
  period,
  formatRate,
  nearZero,
  pxPerUnit,
  x,
  y,
  index = 0,
}: PeriodValueLabelProps) {
  const row = rows[index];
  if (x == null || y == null || !row) return null;
  const own = period === 'A' ? row.rate : (row.compareRate ?? null);
  const other = period === 'A' ? (row.compareRate ?? null) : row.rate;
  if (own == null) return null;
  const above = other == null || own > other || (own === other && period === 'A');
  const right = !above && own <= nearZero;
  let labelX = Number(x);
  let labelY = Number(y) - VALUE_LABEL_OFFSET;
  if (right) {
    labelX += RIGHT_OFFSET;
    // Figma 0.0% on the axis: 19 over the point (as the labels above), 18 right of it.
    labelY = Number(y) - VALUE_LABEL_OFFSET;
    // The other period's label sits above its own point at the same stage; when both rates are
    // near 0 the two are at about the same height (0.0% / 0.0%, 3.1% / 0.0%): this one moves
    // right until RIGHT_LABEL_CLEAR from it. Apart, it keeps Figma's 18.
    if (other != null) {
      const size = (p: 'A' | 'B') =>
        p === 'A' ? TYPOGRAPHY.label.sStrong.fontSize : TYPOGRAPHY.caption.fontSize;
      const otherPeriod = period === 'A' ? 'B' : 'A';
      const height = CHART_GEOMETRY.captionHalfLine * 2;
      const otherBox = labelBox(
        Number(x),
        Number(y) - (other - own) * pxPerUnit - VALUE_LABEL_OFFSET,
        estimateLabelWidth(formatRate(other), size(otherPeriod)),
        height,
      );
      const ownBox = labelBox(
        labelX,
        labelY,
        estimateLabelWidth(formatRate(own), size(period)),
        height,
        'start',
      );
      labelX += shiftRight(ownBox, otherBox, RIGHT_LABEL_CLEAR);
    }
  } else if (!above) labelY = Number(y) + UNDER_OFFSET;
  return (
    <text
      x={labelX}
      y={labelY}
      textAnchor={right ? 'start' : 'middle'}
      dominantBaseline="central"
      data-period={period}
      className={
        period === 'A'
          ? 'fill-ak-viz-period-current text-ak-label-s-strong'
          : 'fill-ak-viz-period-compare-text text-ak-caption'
      }
    >
      {formatRate(own)}
    </text>
  );
}

/**
 * Two-period geometry (Figma 1451:11967 Plot 560): stage, A and B lines under the axis (20 + 18
 * + 18 with 2 between, 8 under the axis), the band 72 wide with radius/sm reaching 4 under B.
 */
const COMPARE_X_AXIS_HEIGHT = 560 - 470;
/** The band reaches 4 under the B line (Figma 548): 78 under the axis. */
const COMPARE_BAND_BELOW = COMPARE_X_AXIS_HEIGHT - SPACE['12'];
const COMPARE_BAND_WIDTH = SPACE['64'] + SPACE['8'];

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
  /**
   * The same stages over the compare period B (Figma 1451:11967), in the order of `data`: a
   * dashed compare-ink line with hollow points, each period's value at its point and "A 1/3런 ·
   * B 2/8런" under each stage. Omit (B empty) for the one-period chart.
   */
  compareData?: readonly StageRateDatum[];
}

/** Figma 1043:15862: 64 wide, from the top grid line to the baseline. */
const HIGHLIGHT_WIDTH = SPACE['64'];

interface StageBandProps {
  twoPeriods?: boolean;
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
}

/**
 * The band centered in its stage's slot (ReferenceArea gives the whole slot). Two periods
 * (Figma 1451:11936): 72 wide, radius/sm, down to 4 under the B line.
 */
function StageBand({ x = 0, y = 0, width = 0, height = 0, twoPeriods }: StageBandProps) {
  const center = Number(x) + Number(width) / 2;
  const bandWidth = twoPeriods ? COMPARE_BAND_WIDTH : HIGHLIGHT_WIDTH;
  return (
    <rect
      x={center - bandWidth / 2}
      y={Number(y)}
      width={bandWidth}
      height={Number(height) + (twoPeriods ? COMPARE_BAND_BELOW : 0)}
      rx={twoPeriods ? RADIUS.sm : 0}
      fill={DATAVIZ.emphasis.selection}
      data-part="stage-band"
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
  compareData,
}: DotLineChartProps) {
  const [announcement, setAnnouncement] = useState('');
  const rateOf = (datum: StageRateDatum) =>
    datum.total > 0 ? (datum.count / datum.total) * 100 : null;
  const twoPeriods = compareData !== undefined;
  const rows: ChartRow[] = data.map((datum) => {
    const compare = compareData?.find((item) => item.stage === datum.stage);
    return {
      ...datum,
      rate: rateOf(datum),
      ...(compare ? { compare, compareRate: rateOf(compare) } : {}),
    };
  });
  // A fixed `max` keeps the 5% step; otherwise the hub's scale (rateScale: max × 1.15 rounded
  // to a nice top, at most 100%), over both periods.
  const scale = rateScale(
    Math.max(0, ...rows.flatMap((row) => [row.rate ?? 0, row.compareRate ?? 0])),
  );
  const top = max ?? scale.top;
  const ticks =
    max === undefined
      ? scale.ticks
      : Array.from({ length: Math.floor(max / STEP) + 1 }, (_, i) => i * STEP);
  const tickDigits = max === undefined ? tickDecimals(scale.step) : 0;
  // Two periods (Figma 1451:11967 Plot 560): the top grid at 24, the baseline at 470 (the three
  // lines under it fill the 90 below).
  const oneMargin =
    max === undefined && scale.capped
      ? { ...CHART_GEOMETRY.margin, top: CAPPED_MARGIN_TOP }
      : CHART_GEOMETRY.margin;
  // Two periods: the grid 4 short of the right edge (Figma 44–516 of 520).
  const margin = twoPeriods
    ? { ...CHART_GEOMETRY.margin, top: SPACE['24'], right: SPACE['4'], bottom: 0 }
    : oneMargin;
  // px per percent between the top grid and the baseline (the value labels find each other).
  const xAxisHeight = twoPeriods ? COMPARE_X_AXIS_HEIGHT : X_AXIS_HEIGHT;
  const pxPerUnit = (plotHeight - margin.top - margin.bottom - xAxisHeight) / top;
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
    compareTotal: row.compare?.total,
    solid: row.rate == null || isLowSample(row.total) ? null : row.rate,
    ...Object.fromEntries(
      lowSegments.flatMap((end) => (i === end || i === end - 1 ? [[`low${end}`, row.rate]] : [])),
    ),
  }));
  const config: ChartConfig = {
    rate: { label: metricLabel, color: DATAVIZ.period.current, marker: 'circle' },
  };
  const describeRow = (row: ChartRow) => {
    const a = `${row.rate == null ? MISSING : formatRateDefault(row.rate)} · ${row.count}/${row.total}${unit}`;
    if (!row.compare) return `${row.stage} ${metricLabel} ${a}`;
    const b = `${row.compareRate == null ? MISSING : formatRateDefault(row.compareRate)} · ${row.compare.count}/${row.compare.total}${unit}`;
    return `${row.stage} ${metricLabel} 조회 A ${a} · 비교 B ${b}`;
  };
  if (twoPeriods) {
    config.compareRate = {
      label: `${metricLabel} · 비교 B`,
      color: DATAVIZ.period.compareInk,
      marker: 'circle',
    };
    config.rate = { ...config.rate, label: `${metricLabel} · 조회 A` };
  }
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
          <ChartYAxis
            ticks={ticks}
            formatValue={(value) => `${formatFixed(value, tickDigits)}%`}
            // Two periods: labels end at 38, the plot 6 after them (Figma 44).
            minWidth={twoPeriods ? SPACE['40'] + SPACE['4'] : undefined}
            labelGap={twoPeriods ? SPACE['6'] : undefined}
            // Two periods: the y labels in AK/Body/S (Figma 14/20).
            tick={twoPeriods ? <ChartAxisTick axis="y" labelText="body-s" /> : undefined}
          />
          {/* Points sit in the middle of equal stage bands (Figma 124 for the first at 700). */}
          <XAxis
            dataKey="stage"
            scale="band"
            height={twoPeriods ? COMPARE_X_AXIS_HEIGHT : X_AXIS_HEIGHT}
            axisLine={false}
            tickLine={false}
            tickSize={0}
            tickMargin={CHART_GEOMETRY.tickGap}
            interval={0}
            tick={
              <StageTick
                rows={rows}
                unit={unit}
                highlightStage={highlightStage}
                twoPeriods={twoPeriods}
              />
            }
          />
          {highlightStage !== undefined && rows.some((row) => row.stage === highlightStage) ? (
            <ReferenceArea
              x1={highlightStage}
              x2={highlightStage}
              y1={0}
              y2={top}
              shape={<StageBand twoPeriods={twoPeriods} />}
              ifOverflow={twoPeriods ? 'visible' : 'hidden'}
            />
          ) : null}
          {twoPeriods ? (
            <Line
              dataKey="compareRate"
              stroke={DATAVIZ.period.compareInk}
              strokeWidth={COMPARE_LINE.width}
              strokeDasharray={COMPARE_LINE.dash}
              strokeLinejoin="round"
              dot={periodDot('B', DATAVIZ.period.compareInk, {
                valueKey: 'compareRate',
                sampleKey: 'compareTotal',
              })}
              activeDot={false}
              {...NO_ANIMATION}
            >
              <LabelList
                dataKey="compareRate"
                content={
                  <PeriodValueLabel
                    rows={rows}
                    period="B"
                    formatRate={formatRateDefault}
                    nearZero={top * 0.06}
                    pxPerUnit={pxPerUnit}
                  />
                }
              />
            </Line>
          ) : null}
          {twoPeriods ? (
            <Line
              dataKey="rate"
              stroke={DATAVIZ.period.current}
              strokeWidth={STROKE.chartLine}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={periodDot('A', DATAVIZ.period.current, { valueKey: 'rate', sampleKey: 'total' })}
              activeDot={false}
              {...NO_ANIMATION}
            >
              <LabelList
                dataKey="rate"
                content={
                  <PeriodValueLabel
                    rows={rows}
                    period="A"
                    formatRate={formatRateDefault}
                    nearZero={top * 0.06}
                    pxPerUnit={pxPerUnit}
                  />
                }
              />
            </Line>
          ) : null}
          <Line
            hide={twoPeriods}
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
          {(twoPeriods ? [] : lowSegments).map((end) => (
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
          {/* Dots and value labels on top of the dimmed segments; carries the tooltip row. With two
              periods it is hidden (the A line above carries the row), so it lists no row. */}
          <Line
            hide={twoPeriods}
            dataKey="rate"
            stroke="none"
            dot={renderDot}
            activeDot={false}
            tooltipType={twoPeriods ? 'none' : undefined}
            {...NO_ANIMATION}
          >
            <LabelList
              dataKey="rate"
              content={<ValueLabel rows={rows} formatRate={formatRateDefault} />}
            />
          </Line>
          <ChartTooltip
            // A then B (B's line is drawn first, under A's).
            rowOrder="config"
            cursor={false}
            defaultIndex={defaultTooltipIndex}
            formatTitle={(stage) => String(stage)}
            formatValue={(value, key, datum) => {
              const compare = key === 'compareRate';
              const count = compare
                ? (datum as ChartRow).compare?.count
                : readNumber(datum, 'count');
              const total = readNumber(datum, compare ? 'compareTotal' : 'total');
              return `${formatRateDefault(value)} · ${count ?? 0}/${total ?? 0}${unit}`;
            }}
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
