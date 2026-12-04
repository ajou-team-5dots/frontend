import { useId } from 'react';

import { CHART_GEOMETRY, formatCount } from '@/components/charts/parts/chart-config';
import { LegendItem } from '@/components/display/legend-item';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, RADIUS, SPACE } from '@/styles/tokens';

import { ChartEmpty } from './chart-empty';

/** Comparison group spread for one metric. */
export interface RangeDotRange {
  min: number;
  mean: number;
  max: number;
}

/** One metric row: its own scale, the comparison range and the selected monster's value. */
export interface RangeDotRow {
  key: string;
  /** AK/Label/S-Strong, e.g. "교전 수". */
  label: string;
  value: number;
  /** null when there is no comparison group (no band, no difference). */
  range: RangeDotRange | null;
  /** Value text, e.g. 6576 → "6,576회". Default thousands separators. */
  formatValue?: (value: number) => string;
  /** Min/max text under the band. Default thousands separators ("최대 4,072"). */
  formatScale?: (value: number) => string;
}

interface RangeDotProps {
  /** Accessible name of the chart (role="figure"). */
  label: string;
  rows: readonly RangeDotRow[];
  className?: string;
}

// Figma 326:1762: rows every 54; in a row the band is 16 high at y 10, the mean tick 2×24 at
// y 6, the dot 12 across centered at y 18, min/max labels at y 30.
const ROW_HEIGHT = 54;
const BAND_TOP = 10;
const BAND_HEIGHT = 16;
const BAND_CENTER = BAND_TOP + BAND_HEIGHT / 2;
const TICK_OVERHANG = SPACE['4'];
const TICK_WIDTH = 2;
/** Dot 12 across: radius 5 + 2 bg/surface ring (stroke centered on r 5). */
const DOT_RADIUS = 5;
const DOT_RING = 2;
/** Min/max labels: 18 line box from y 30, centered like ChartAxisTick. */
/** Out-of-range values get 5% room past the dot (Figma 300:869–871). */
const OUT_OF_RANGE_PAD = 0.05;
const SCALE_LABEL_MIDDLE = BAND_TOP + BAND_HEIGHT + SPACE['4'] + CHART_GEOMETRY.captionHalfLine;

function percentAt(value: number, lo: number, hi: number): number {
  return hi === lo ? 50 : ((value - lo) / (hi - lo)) * 100;
}

/** "평균보다 ▲458%" / "▼17%"; arrows in text/secondary, no direction color (Figma). */
function differenceText(value: number, mean: number): string | null {
  if (mean === 0) return null;
  const diff = Math.round(((value - mean) / Math.abs(mean)) * 100);
  if (diff === 0) return '평균과 같음';
  return `평균보다 ${diff > 0 ? '▲' : '▼'}${formatCount(Math.abs(diff))}%`;
}

function RowPlot({ row }: { row: RangeDotRow }) {
  const clipId = `range-band-${useId().replace(/[^\w-]/g, '')}`;
  const format = row.formatValue ?? formatCount;
  const formatScale = row.formatScale ?? formatCount;
  const { range } = row;
  if (!range) {
    return (
      <svg height={ROW_HEIGHT} className="min-w-0 flex-1 overflow-visible">
        <text
          x={0}
          y={BAND_CENTER}
          dominantBaseline="central"
          className="fill-ak-text-secondary text-ak-caption"
        >
          비교 대상 없음
        </text>
      </svg>
    );
  }
  // Out of range: the row's scale grows 5% past the value so the dot sits outside a shorter
  // band (Figma 300:869–871: [39, 6,576 × 1.05]).
  // A value of 0 has no size of its own, so it pads by 5% of the comparison range instead.
  const pad = (Math.abs(row.value) || range.max - range.min) * OUT_OF_RANGE_PAD;
  const lo = row.value < range.min ? row.value - pad : range.min;
  const hi = row.value > range.max ? row.value + pad : range.max;
  const minAt = percentAt(range.min, lo, hi);
  const maxAt = percentAt(range.max, lo, hi);
  const meanAt = `${percentAt(range.mean, lo, hi)}%`;
  const valueAt = `${percentAt(row.value, lo, hi)}%`;
  const summary = `비교 대상 최소 ${formatScale(range.min)}, 평균 ${formatScale(range.mean)}, 최대 ${formatScale(range.max)}, 선택 몬스터 ${format(row.value)}`;
  return (
    <svg
      height={ROW_HEIGHT}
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
      />
      <circle
        cx={valueAt}
        cy={BAND_CENTER}
        r={DOT_RADIUS}
        fill={DATAVIZ.emphasis.value}
        stroke={COLOR.bg.surface}
        strokeWidth={DOT_RING}
      />
      <g className="fill-ak-text-secondary text-ak-caption">
        <text x={`${minAt}%`} y={SCALE_LABEL_MIDDLE} dominantBaseline="central">
          최소 {formatScale(range.min)}
        </text>
        <text x={`${maxAt}%`} y={SCALE_LABEL_MIDDLE} textAnchor="end" dominantBaseline="central">
          최대 {formatScale(range.max)}
        </text>
      </g>
    </svg>
  );
}

/**
 * Figma Chart / 분포와 비교 / 범위 점 그래프 (326:1762): per metric, where the selected monster
 * sits in its comparison group. Each row has its own scale: band = group min–max, tick = group
 * mean, dot = this monster (outside the band when out of range). The value and the difference
 * from the mean are written on the right.
 */
export function RangeDot({ label, rows, className }: RangeDotProps) {
  if (rows.length === 0) {
    return <ChartEmpty label={label} height={ROW_HEIGHT} className={className} />;
  }
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col gap-ak-16 font-sans', className)}
    >
      {/* Figma 오타 판단: the legend shows a dashed mean (Dash) but the mark is a solid tick, so
          the legend uses the solid Line marker. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8">
        <LegendItem label="비교 대상 최소–최대" markerClassName="text-ak-viz-emphasis-band" />
        <LegendItem
          label="비교 대상 평균"
          shape="line"
          markerClassName="text-ak-viz-emphasis-reference"
        />
        <LegendItem label="선택 몬스터" shape="circle" />
      </div>
      <ul>
        {rows.map((row) => {
          const difference = row.range ? differenceText(row.value, row.range.mean) : null;
          return (
            <li key={row.key} className="flex items-start">
              {/* Figma name at y 9: no 9 token, so 8 (Figma 오타 판단). Columns 170: no token. */}
              <span className="w-42.5 shrink-0 pt-ak-8 pr-ak-8 text-ak-label-s-strong text-ak-text-primary">
                {row.label}
              </span>
              <RowPlot row={row} />
              <span className="flex w-42.5 shrink-0 flex-col items-end gap-ak-2 pt-ak-8 text-right">
                <span className="pt-ak-2 text-ak-label-m-strong text-ak-text-primary">
                  {(row.formatValue ?? formatCount)(row.value)}
                </span>
                {difference && (
                  <span className="text-ak-caption text-ak-text-secondary">{difference}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
