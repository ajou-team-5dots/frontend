import {
  CHART_GEOMETRY,
  LOW_SAMPLE_MIN,
  formatCount,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';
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
  share: number;
  count: number;
  /** Bar color. Default viz/emphasis/value; the one emphasized row uses its meaning color. */
  color?: DataVizColor;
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
}: {
  ticks: number[];
  max: number;
  from: number;
  to: number;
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
      stroke={DATAVIZ.axis.grid}
      strokeWidth={BORDER_WIDTH.thin}
    />
  ));
}

/**
 * Bar from the scale's 0, right end rounded radius/xs. The nested svg is the bar's box (its width
 * is a % of the plot) and clips the square cap that covers the left corners.
 */
function RowBar({ share, max, color }: { share: number; max: number; color: string }) {
  const width = Math.min(Math.max(share, 0), max) / max;
  if (width === 0) return null;
  const r = CHART_GEOMETRY.barRadius;
  return (
    <svg x={0} y={BAR_TOP} width={`${width * 100}%`} height={BAR_HEIGHT} data-part="bar">
      <rect width="100%" height={BAR_HEIGHT} rx={r} fill={color} />
      <rect width={r} height={BAR_HEIGHT} fill={color} />
    </svg>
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
  if (rows.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={TICK_ROW_HEIGHT + ROW_HEIGHT} />
      </div>
    );
  }
  // A max of 0 (or less) would divide by zero, so it falls back to the data's nice top.
  const scale = scaleOf(Math.max(0, ...rows.map((row) => row.share)));
  const top = max != null && max > 0 ? max : scale.top;
  const ticks = max != null && max > 0 ? [0, top / 4, top / 2, (top * 3) / 4, top] : scale.ticks;
  const lowSample = rows.reduce((sum, row) => sum + row.count, 0) < LOW_SAMPLE_MIN;
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col font-sans', className)}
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
            <svg
              height={i === rows.length - 1 ? LAST_ROW_HEIGHT : ROW_HEIGHT}
              className="min-w-0 flex-1 overflow-visible"
              aria-hidden
            >
              <GridLines
                ticks={ticks}
                max={top}
                from={0}
                to={i === rows.length - 1 ? LAST_ROW_HEIGHT : ROW_HEIGHT}
              />
              <RowBar
                share={row.share}
                max={top}
                color={lowSample ? DATAVIZ.lowSample : (row.color ?? DATAVIZ.emphasis.value)}
              />
            </svg>
            <span className="w-35 shrink-0 pt-ak-6 text-right text-ak-label-s-strong text-ak-text-primary">
              {formatFixed(row.share, 1)}% · {formatCount(row.count)}
              {countUnit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
