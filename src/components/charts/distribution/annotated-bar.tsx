'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import { useMarkTooltip } from '@/components/charts/parts/mark-tooltip';
import { PeriodBarRect } from '@/components/charts/parts/period-bar';
import { ChartTooltipContent } from '@/components/charts/parts/tooltip';
import {
  CHART_GEOMETRY,
  LOW_SAMPLE_MIN,
  formatCount,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

import { formatFixed, formatPercent, niceStep } from './scale';

/** One category: name with its definition under it, share of the whole and the raw count. */
export interface AnnotatedBarRow {
  key: string;
  /** AK/Label/S-Strong, e.g. "사망". */
  label: string;
  /** AK/Caption text/secondary under the name, e.g. "교전 중 플레이어 사망". */
  description: string;
  /** Share of the denominator, %. Written with one decimal ("0.0%"). */
  share: number | null;
  count: number;
  /** Bar color. Default viz/period/current; the one emphasized row uses its meaning color. */
  color?: DataVizColor;
  /**
   * The same category over the compare period B. When any row has one, the chart draws the
   * period comparison (Figma 1451:11737): A's bar over B's in every row, values beside the bars.
   */
  compare?: { share: number | null; count: number };
}

interface AnnotatedBarProps {
  /** Accessible name of the chart (role="figure"), e.g. the card title. */
  label: string;
  /** In decision order (사망 → 퇴장 → 이탈 …), not sorted by value. */
  rows: readonly AnnotatedBarRow[];
  /**
   * Right end of the % scale, ticked every quarter. Default: as the analysis dashboard (monster.js
   * m11), a nice step (1 · 2 · 2.5 · 5 × 10ⁿ) for 4 steps over the largest share + 5%, at most
   * 100 (53.2% → 0–60 by 20, 67.3% → 0–80 by 20).
   */
  max?: number;
  /** Count unit after the number. */
  countUnit?: string;
  className?: string;
}

// Figma 326:1647 Plot 322: tick labels 0–18, grid from 18 down, rows every 50 starting 8 below
// the labels; in a row the bar (18 high) starts 6 below the name. The last row ends 8 under its
// description (46), so the grid stops at 322.
const TICK_LABEL_HEIGHT = TYPOGRAPHY.caption.lineHeight;
const TICK_ROW_HEIGHT = TICK_LABEL_HEIGHT + CHART_GEOMETRY.tickGap;
const ROW_HEIGHT = 50;
const LAST_ROW_HEIGHT = 46;
const BAR_TOP = SPACE['6'];
/** Figma bar height 18 (hard value; Spec 300:729 "막대 높이 18"). */
const BAR_HEIGHT = 18;
const SCALE_HEADROOM = 1.05;
const SCALE_STEPS = 4;
const PERCENT_TOP = 100;

/** Scale end and ticks: monster.js m11 nice(min(100, max × 1.05), 4). */
function scaleOf(largest: number): { top: number; ticks: number[] } {
  const target = Math.min(PERCENT_TOP, largest * SCALE_HEADROOM);
  const step = niceStep(target, SCALE_STEPS);
  const top = target > 0 ? step * Math.ceil(target / step - 1e-9) : step * SCALE_STEPS;
  const count = Math.round(top / step);
  return {
    top,
    ticks: Array.from({ length: count + 1 }, (_, i) => Number((step * i).toPrecision(12))),
  };
}

function GridLines({
  ticks,
  max,
  from,
  to,
  baseline = false,
}: {
  ticks: number[];
  max: number;
  from: number;
  to: number;
  /** Draw the 0 line in viz/axis/baseline (period comparison, Figma 1451:11737). */
  baseline?: boolean;
}) {
  return ticks.map((tick) => (
    <line
      key={tick}
      x1={`${(tick / max) * 100}%`}
      x2={`${(tick / max) * 100}%`}
      y1={from}
      y2={to}
      // Like Figma's 1px rectangles: the line covers x → x + 1 (200–201), not 199.5–200.5.
      transform={`translate(${BORDER_WIDTH.thin / 2} 0)`}
      stroke={baseline && tick === 0 ? DATAVIZ.axis.baseline : DATAVIZ.axis.grid}
      strokeWidth={BORDER_WIDTH.thin}
    />
  ));
}

/**
 * Bar from the scale's 0, right end rounded radius/xs. The nested svg is the bar's box (its width
 * is a % of the plot) and clips the square cap that covers the left corners.
 */
function RowBar({ share, max, color }: { share: number | null; max: number; color: string }) {
  const width = Math.min(Math.max(share ?? 0, 0), max) / max;
  if (width === 0) return null;
  const r = CHART_GEOMETRY.barRadius;
  return (
    <svg x={0} y={BAR_TOP} width={`${width * 100}%`} height={BAR_HEIGHT} data-part="bar">
      <rect width="100%" height={BAR_HEIGHT} rx={r} fill={color} />
      <rect width={r} height={BAR_HEIGHT} fill={color} />
    </svg>
  );
}

// ---------- 기간 비교 (Figma 1451:11737) ----------

// Rows every 59 (Figma; the HTML name rows' h-14.75, Tailwind scale, no 59 token), the plot 8
// longer than the last row (Figma Plot 388: grid to 380). The name line 4 under the row top with A's 16-high bar on it (5–21), the definition line under it
// with B's bar (26–42), 5 apart. Values 8 right of each bar end, on a bg/surface backing 14 high
// so grid lines do not cross them. Hard values in Figma (no token).
const PERIOD_ROW_HEIGHT = 59;
const PERIOD_BAR_HEIGHT = 16;
const PERIOD_A_TOP = 5;
const PERIOD_B_TOP = 26;
const VALUE_GAP = SPACE['8'];
const BACKING_HEIGHT = 14;
const BACKING_PAD = SPACE['2'];

/** Width of an element, kept up to date as it resizes (0 before the first measure). */
function useWidth<T extends Element>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(() => setWidth(element.getBoundingClientRect().width));
    observer.observe(element);
    setWidth(element.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A value label on a bg/surface backing measured from its text. */
function BackedValue({
  x,
  y,
  text,
  period,
}: {
  x: number;
  y: number;
  text: string;
  period: 'A' | 'B';
}) {
  const ref = useRef<SVGTextElement>(null);
  const [textWidth, setTextWidth] = useState(0);
  useLayoutEffect(() => {
    let mounted = true;
    const measure = () => {
      if (mounted) setTextWidth(ref.current?.getBBox().width ?? 0);
    };
    measure();
    document.fonts.ready.then(measure).catch(() => {});
    return () => {
      mounted = false;
    };
  }, [text]);
  return (
    <g data-part="value-label" data-period={period}>
      {textWidth > 0 && (
        <rect
          x={x - BACKING_PAD}
          y={y - BACKING_HEIGHT / 2}
          width={textWidth + BACKING_PAD * 2}
          height={BACKING_HEIGHT}
          fill={COLOR.bg.surface}
        />
      )}
      <text
        ref={ref}
        x={x}
        y={y}
        dominantBaseline="central"
        className={
          period === 'A'
            ? 'fill-ak-text-primary text-ak-label-s-strong'
            : 'fill-ak-viz-period-compare-text text-ak-caption'
        }
      >
        {text}
      </text>
    </g>
  );
}

/** "67.3% · 35회"; a period without unkilled encounters (null share) reads "– · 0회". */
const valueText = (share: number | null, count: number, unit: string) =>
  `${share == null ? '–' : `${formatFixed(share, 1)}%`} · ${formatCount(count)}${unit}`;

/** Chart root with one tab stop for its rows' tooltips (useMarkTooltip). */
const FOCUSABLE_ROOT = 'relative rounded-md outline-hidden focus-visible:shadow-ak-focus-ring';

interface RowTooltipProps {
  row: AnnotatedBarRow;
  countUnit: string;
  /** Each period's bars hatched (under LOW_SAMPLE_MIN encounters in all). */
  lowA: boolean;
  lowB?: boolean;
  /** The bar color the row is drawn in without B. */
  color?: string;
  periods: boolean;
}

/**
 * A row's tooltip (Figma Tooltip Type=Data): the category, then the value as the bar writes it,
 * A then B with B, and "표본 부족" when that period's bars are hatched.
 */
function RowTooltip({ row, countUnit, lowA, lowB = false, color, periods }: RowTooltipProps) {
  const low = (isLow: boolean) => (isLow ? ' · 표본 부족' : '');
  return (
    <ChartTooltipContent
      title={row.label}
      rows={[
        {
          key: 'A',
          label: periods ? '조회 A' : '조회 기간',
          value: `${valueText(row.share, row.count, countUnit)}${low(lowA)}`,
          color: color ?? row.color ?? DATAVIZ.period.current,
          marker: 'bar',
        },
        ...(row.compare
          ? [
              {
                key: 'B',
                label: '비교 B',
                value: `${valueText(row.compare.share, row.compare.count, countUnit)}${low(lowB)}`,
                color: DATAVIZ.period.compareInk,
                marker: 'bar' as const,
              },
            ]
          : []),
      ]}
    />
  );
}

/**
 * Figma Chart / 기간 비교 / 묶은 가로 막대(설명 포함) (1451:11737): per category A's bar (on the
 * name line) over B's (on the definition line) on one % scale, "67.3% · 35회" 8 right of each
 * bar (A AK/Label/S-Strong text/primary, B AK/Caption compare-text). Under 30 encounters in all
 * a period's bars are hatched.
 */
function PeriodAnnotatedBar({
  label,
  rows,
  max,
  countUnit,
  className,
}: Required<Pick<AnnotatedBarProps, 'label' | 'rows' | 'countUnit'>> &
  Pick<AnnotatedBarProps, 'max' | 'className'>) {
  const [plotRef, plotWidth] = useWidth<SVGSVGElement>();
  const largest = Math.max(0, ...rows.flatMap((row) => [row.share ?? 0, row.compare?.share ?? 0]));
  const scale = scaleOf(largest);
  const top = max != null && max > 0 ? max : scale.top;
  const ticks = max != null && max > 0 ? [0, top / 4, top / 2, (top * 3) / 4, top] : scale.ticks;
  const lowA = rows.reduce((sum, row) => sum + row.count, 0) < LOW_SAMPLE_MIN;
  const lowB = rows.reduce((sum, row) => sum + (row.compare?.count ?? 0), 0) < LOW_SAMPLE_MIN;
  const x = (share: number | null) => (Math.min(Math.max(share ?? 0, 0), top) / top) * plotWidth;
  const height = rows.length * PERIOD_ROW_HEIGHT;
  const tip = useMarkTooltip(rows.length, (i) => (
    <RowTooltip row={rows[i]} countUnit={countUnit} lowA={lowA} lowB={lowB} periods />
  ));
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col pb-ak-8 font-sans', FOCUSABLE_ROOT, className)}
      {...tip.rootProps}
    >
      <div className="flex" aria-hidden>
        {/* Figma: the scale from 209 (label column 200 + 9) to 80% at 680, 109 right of it for
            the values (Tailwind w-52.25 · w-27.25: no space token that large). */}
        <div className="w-52.25 shrink-0" />
        <svg height={TICK_ROW_HEIGHT} className="min-w-0 flex-1 overflow-visible">
          {ticks.map((tick) => (
            <text
              key={tick}
              x={`${(tick / top) * 100}%`}
              y={CHART_GEOMETRY.captionHalfLine}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-ak-viz-axis-label text-ak-caption"
            >
              {formatPercent(tick)}
            </text>
          ))}
          <GridLines
            ticks={ticks}
            max={top}
            from={TICK_LABEL_HEIGHT + SPACE['2']}
            to={TICK_ROW_HEIGHT}
            baseline
          />
        </svg>
        <div className="w-27.25 shrink-0" />
      </div>
      <div className="flex">
        <ul className="w-52.25 shrink-0">
          {rows.map((row) => (
            <li key={row.key} className="flex h-14.75 flex-col gap-ak-2 pt-ak-4 pr-ak-8">
              <span className="text-ak-label-s-strong text-ak-text-primary">{row.label}</span>
              <span className="text-ak-caption text-ak-text-secondary">{row.description}</span>
              {/* The values live in the aria-hidden plot; screen readers get them here. */}
              <span className="sr-only">
                {[
                  `조회 A ${valueText(row.share, row.count, countUnit)}`,
                  ...(row.compare
                    ? [`비교 B ${valueText(row.compare.share, row.compare.count, countUnit)}`]
                    : []),
                ].join(', ')}
              </span>
            </li>
          ))}
        </ul>
        <svg ref={plotRef} height={height} className="min-w-0 flex-1 overflow-visible" aria-hidden>
          <GridLines ticks={ticks} max={top} from={0} to={height} baseline />
          {plotWidth > 0 &&
            rows.map((row, i) => {
              const rowTop = i * PERIOD_ROW_HEIGHT;
              const aEnd = x(row.share);
              return (
                <g key={row.key} data-row={row.key} {...tip.markProps(i)}>
                  {/* Hover target: the whole row of the plot, bars and values. */}
                  <rect
                    data-part="hover-target"
                    y={rowTop}
                    width={plotWidth}
                    height={PERIOD_ROW_HEIGHT}
                    fill="transparent"
                  />
                  <PeriodBarRect
                    period="A"
                    y={rowTop + PERIOD_A_TOP}
                    width={aEnd}
                    height={PERIOD_BAR_HEIGHT}
                    color={row.color}
                    lowSample={lowA}
                  />
                  <BackedValue
                    period="A"
                    x={aEnd + VALUE_GAP}
                    y={rowTop + PERIOD_A_TOP + PERIOD_BAR_HEIGHT / 2}
                    text={valueText(row.share, row.count, countUnit)}
                  />
                  {row.compare && (
                    <>
                      <PeriodBarRect
                        period="B"
                        y={rowTop + PERIOD_B_TOP}
                        width={x(row.compare.share)}
                        height={PERIOD_BAR_HEIGHT}
                        lowSample={lowB}
                      />
                      <BackedValue
                        period="B"
                        x={x(row.compare.share) + VALUE_GAP}
                        y={rowTop + PERIOD_B_TOP + PERIOD_BAR_HEIGHT / 2}
                        text={valueText(row.compare.share, row.compare.count, countUnit)}
                      />
                    </>
                  )}
                </g>
              );
            })}
        </svg>
        <div className="w-27.25 shrink-0" />
      </div>
      {tip.tooltip}
    </div>
  );
}

/**
 * Figma Chart / 분포와 비교 / 가로 막대(설명 포함) (326:1647): one bar per category on a shared %
 * scale with ticks and vertical grid on top, each row labelled with a name and its definition
 * (200 column) and the value "% · count" right-aligned (140 column). Rows keep the given order.
 * Definitions of the order go in the card footnote, not in the chart (Figma). Under 30 encounters
 * in all, the bars are drawn in viz/low-sample (monster.js m11 fades them).
 */
export function AnnotatedBar({ label, rows, max, countUnit = '회', className }: AnnotatedBarProps) {
  const lowSample = rows.reduce((sum, row) => sum + row.count, 0) < LOW_SAMPLE_MIN;
  const barColor = (row: AnnotatedBarRow) =>
    lowSample ? DATAVIZ.lowSample : (row.color ?? DATAVIZ.period.current);
  const tip = useMarkTooltip(rows.length, (i) => (
    <RowTooltip
      row={rows[i]}
      countUnit={countUnit}
      lowA={lowSample}
      color={barColor(rows[i])}
      periods={false}
    />
  ));
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={TICK_ROW_HEIGHT + ROW_HEIGHT} />
      </div>
    );
  }
  if (rows.some((row) => row.compare)) {
    return (
      <PeriodAnnotatedBar
        label={label}
        rows={rows}
        max={max}
        countUnit={countUnit}
        className={className}
      />
    );
  }
  // A max of 0 (or less) would divide by zero, so it falls back to the data's nice top.
  const scale = scaleOf(Math.max(0, ...rows.map((row) => row.share ?? 0)));
  const top = max != null && max > 0 ? max : scale.top;
  const ticks = max != null && max > 0 ? [0, top / 4, top / 2, (top * 3) / 4, top] : scale.ticks;
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col font-sans', FOCUSABLE_ROOT, className)}
      {...tip.rootProps}
    >
      <div className="flex" aria-hidden>
        {/* Figma label column 200 and value column 140: no space token that large. */}
        <div className="w-50 shrink-0" />
        <svg height={TICK_ROW_HEIGHT} className="min-w-0 flex-1 overflow-visible">
          {ticks.map((tick) => (
            <text
              key={tick}
              x={`${(tick / top) * 100}%`}
              y={CHART_GEOMETRY.captionHalfLine}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-ak-viz-axis-label text-ak-caption"
            >
              {formatPercent(tick)}
            </text>
          ))}
          <GridLines ticks={ticks} max={top} from={TICK_LABEL_HEIGHT} to={TICK_ROW_HEIGHT} />
        </svg>
        <div className="w-35 shrink-0" />
      </div>
      <ul>
        {rows.map((row, i) => (
          <li key={row.key} className="flex items-start">
            <div className="flex w-50 shrink-0 flex-col gap-ak-2 pr-ak-8">
              <span className="text-ak-label-s-strong text-ak-text-primary">{row.label}</span>
              <span className="text-ak-caption text-ak-text-secondary">{row.description}</span>
            </div>
            {/* Hover target: the row's plot (the bar and the space after it). */}
            <svg
              height={i === rows.length - 1 ? LAST_ROW_HEIGHT : ROW_HEIGHT}
              className="min-w-0 flex-1 overflow-visible"
              aria-hidden
              data-row={row.key}
              data-part="hover-target"
              {...tip.markProps(i)}
            >
              <GridLines
                ticks={ticks}
                max={top}
                from={0}
                to={i === rows.length - 1 ? LAST_ROW_HEIGHT : ROW_HEIGHT}
              />
              <RowBar share={row.share} max={top} color={barColor(row)} />
            </svg>
            <span className="w-35 shrink-0 pt-ak-6 text-right text-ak-label-s-strong text-ak-text-primary">
              {row.share == null ? '–' : `${formatFixed(row.share, 1)}%`} · {formatCount(row.count)}
              {countUnit}
            </span>
          </li>
        ))}
      </ul>
      {tip.tooltip}
    </div>
  );
}
