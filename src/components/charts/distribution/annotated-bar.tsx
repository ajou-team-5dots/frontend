import {
  CHART_GEOMETRY,
  formatCount,
  type DataVizColor,
} from '@/components/charts/parts/chart-config';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ, SPACE, TYPOGRAPHY } from '@/styles/tokens';

import { ChartEmpty } from './chart-empty';
import { formatPercent, niceMax, ticksTo } from './scale';

/** One category: name with its definition under it, share of the whole and the raw count. */
export interface AnnotatedBarRow {
  key: string;
  /** AK/Label/S-Strong, e.g. "사망". */
  label: string;
  /** AK/Caption text/secondary under the name, e.g. "교전 중 플레이어 사망". */
  description: string;
  /** Share of the denominator, %. */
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
  /** Right end of the % scale (ticks 0 · half · max). Default: a nice number above the largest. */
  max?: number;
  /** AK/Caption text/secondary below the rows. */
  footnote?: string;
  /** Count unit after the number. */
  countUnit?: string;
  className?: string;
}

// Figma 326:1647: tick labels 0–18, grid from 18 down, rows every 50 starting 8 below the
// labels; in a row the bar (18 high) starts 6 below the name.
const TICK_LABEL_HEIGHT = TYPOGRAPHY.caption.lineHeight;
const TICK_ROW_HEIGHT = TICK_LABEL_HEIGHT + CHART_GEOMETRY.tickGap;
const ROW_HEIGHT = 50;
const BAR_TOP = SPACE['6'];
/** Figma bar height 18 (hard value; Spec 300:729 "막대 높이 18"). */
const BAR_HEIGHT = 18;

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
    <svg x={0} y={BAR_TOP} width={`${width * 100}%`} height={BAR_HEIGHT}>
      <rect width="100%" height={BAR_HEIGHT} rx={r} fill={color} />
      <rect width={r} height={BAR_HEIGHT} fill={color} />
    </svg>
  );
}

/**
 * Figma Chart / 분포와 비교 / 가로 막대(설명 포함) (326:1647): one bar per category on a shared %
 * scale with ticks and vertical grid on top, each row labelled with a name and its definition
 * (200 column) and the value "% · count" right-aligned (170 column). Rows keep the given order.
 */
export function AnnotatedBar({
  label,
  rows,
  max,
  footnote,
  countUnit = '회',
  className,
}: AnnotatedBarProps) {
  if (rows.length === 0) {
    return <ChartEmpty label={label} height={TICK_ROW_HEIGHT + ROW_HEIGHT} className={className} />;
  }
  // A max of 0 (or less) would divide by zero, so it falls back to the data's nice top.
  const top = max != null && max > 0 ? max : niceMax(Math.max(0, ...rows.map((row) => row.share)));
  const ticks = ticksTo(top);
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col font-sans', className)}
    >
      <div className="flex" aria-hidden>
        {/* Figma label column 200 and value column 170: no space token that large. */}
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
        <div className="w-42.5 shrink-0" />
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.key} className="flex items-start">
            <div className="flex w-50 shrink-0 flex-col gap-ak-2 pr-ak-8">
              <span className="text-ak-label-s-strong text-ak-text-primary">{row.label}</span>
              <span className="text-ak-caption text-ak-text-secondary">{row.description}</span>
            </div>
            <svg height={ROW_HEIGHT} className="min-w-0 flex-1 overflow-visible" aria-hidden>
              <GridLines ticks={ticks} max={top} from={0} to={ROW_HEIGHT} />
              <RowBar share={row.share} max={top} color={row.color ?? DATAVIZ.emphasis.value} />
            </svg>
            <span className="w-42.5 shrink-0 pt-ak-6 text-right text-ak-label-s-strong text-ak-text-primary">
              {formatPercent(row.share)} · {formatCount(row.count)}
              {countUnit}
            </span>
          </li>
        ))}
      </ul>
      {footnote && <p className="pt-ak-8 text-ak-caption text-ak-text-secondary">{footnote}</p>}
    </div>
  );
}
