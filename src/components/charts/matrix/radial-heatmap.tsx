'use client';

import { useState } from 'react';

import { CHART_GEOMETRY, formatCount } from '@/components/charts/parts/chart-config';
import { ChartTooltipContent } from '@/components/charts/parts/tooltip';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, RADIUS, SPACE, STROKE, TYPOGRAPHY } from '@/styles/tokens';
import { EmptyState } from '@/components/feedback/state-panel';

/** One map: counts by distance ring (inside out) × direction sector (north first, clockwise). */
export interface RadialHeatmapMap {
  key: string;
  /** e.g. "이동 기록". The title adds the total: "이동 기록 · 14,660건". */
  label: string;
  /** All records of this map, including those beyond the last ring. */
  total: number;
  /** cells[ring][sector]; every ring has the same number of sectors. */
  cells: readonly (readonly number[])[];
  /** Records beyond the last ring, e.g. "0건" → "384블록 이상 0건". */
  outsideText: string;
}

interface RadialHeatmapProps {
  /** Accessible name of the chart (role="figure"). */
  label: string;
  /** Usually three maps side by side (이동 · 교전 시작 · 사망) with the same rings and sectors. */
  maps: readonly RadialHeatmapMap[];
  /** Outer edge of each distance ring, blocks (default 0–32 / 32–128 / 128–256 / 256–384). */
  distanceBins?: readonly number[];
  /**
   * Picked stage and the span counted, after "많음" at the end of the scale legend, e.g.
   * "3단계 · 7일 합계" (Figma). The distance rings are explained in the card footnote.
   */
  scopeText?: string;
  className?: string;
  /** 'compact' (default) = the 326:1924 component; 'detail' = the 던전 상세 frame (313:484). */
  layout?: RadialHeatmapLayout;
  /**
   * The same maps over the compare period B, in the order of `maps` (Figma 1451:12441). With
   * them the chart is 3×2: the view's counts on top, A − B per cell under them. Omit (B empty)
   * for one row of maps.
   */
  compareMaps?: readonly RadialHeatmapMap[];
  /** Row heads of the 3×2 layout: each period's dates and what its row shows. */
  periodHeads?: { view: RadialHeatmapPeriodHead; compare: RadialHeatmapPeriodHead };
}

/** A row head of the 3×2 maps: "11.23 – 11.29" and "7일 · 칸별 건수". */
export interface RadialHeatmapPeriodHead {
  dates: string;
  note: string;
}

// Figma 326:1924: fixed ring radii (ring frames 40 · 88 · 136 · 184, not proportional to the
// distance bins), center 9 above the middle of the 238 plot, north up.
interface MapGeometry {
  /** Outer radius of each distance ring. */
  radii: readonly number[];
  plotHeight: number;
  plotWidth: number;
  /** Center below the plot's top. */
  centerY: number;
}

const COMPACT: MapGeometry = {
  radii: [20, 44, 68, 92],
  plotHeight: 238,
  plotWidth: 222,
  centerY: 110,
};

/**
 * layout="detail" (던전 상세 309:101, Plot 313:487): ring frames 48 · 105.2 · 162.6 · 220 around the
 * middle of a 260 plot; title, plot and caption 6 apart; maps 12 apart, the scale 12 under them.
 */
const DETAIL: MapGeometry = {
  radii: [24, 52.6, 81.3, 110],
  plotHeight: 260,
  plotWidth: 266,
  centerY: 130,
};

export type RadialHeatmapLayout = 'compact' | 'detail';

const RING_COUNT = COMPACT.radii.length;
const PLOT_HEIGHT = COMPACT.plotHeight;
/** Entrance dot 10 across: radius 4 + 2 bg/surface ring. */
const ENTRANCE_RADIUS = 4;
const ENTRANCE_RING = 2;
/**
 * Tooltip box inside the svg (foreignObject). Wide enough for the Data tooltip (180 row minimum
 * + 16 padding each side + border = 214) so it does not spill out of the box.
 */
const TOOLTIP_OFFSET = SPACE['12'];
const TOOLTIP_WIDTH = 240;
const TOOLTIP_HEIGHT = 100;
/** Compass labels sit on an 18 line box, centered like ChartAxisTick. */
const HALF_LINE = CHART_GEOMETRY.captionHalfLine;
const DEFAULT_BINS = [32, 128, 256, 384] as const;
const COMPASS_8 = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'] as const;
/** 12 sectors of 30°, as the analysis dashboard names them (dungeon.js polar). */
const COMPASS_12 = [
  '북',
  '북북동',
  '동북동',
  '동',
  '동남동',
  '남남동',
  '남',
  '남남서',
  '서남서',
  '서',
  '서북서',
  '북북서',
] as const;
const LEVELS = 6;

/**
 * 0 = no records (viz/track), 1–6 = share of the map's own maximum in sixths (seq-teal 1–6),
 * ceil(v / max × 6), as dungeon.js polar (line 132).
 */
function levelOf(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(LEVELS, Math.max(1, Math.ceil((count / max) * LEVELS)));
}

const LEVEL_COLORS = [DATAVIZ.track, ...DATAVIZ.seqTeal] as const;

function sectorName(sector: number, sectors: number): string {
  if (sectors === 12) return COMPASS_12[sector];
  return sectors === 8 ? COMPASS_8[sector] : `${Math.round((sector * 360) / sectors)}°`;
}

function binName(ring: number, bins: readonly number[]): string {
  return `${ring === 0 ? 0 : bins[ring - 1]}–${bins[ring]}블록`;
}

function polar(radius: number, angle: number): [number, number] {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

/** Ring sector path: sector 0 is centered on north, angles clockwise. */
function cellPath(ring: number, sector: number, sectors: number, radii: readonly number[]): string {
  const inner = ring === 0 ? 0 : radii[ring - 1];
  const outer = radii[ring];
  const step = (2 * Math.PI) / sectors;
  const start = (sector - 0.5) * step;
  const end = (sector + 0.5) * step;
  const large = step > Math.PI ? 1 : 0;
  const [ox1, oy1] = polar(outer, start);
  const [ox2, oy2] = polar(outer, end);
  if (inner === 0) {
    return `M0 0L${ox1} ${oy1}A${outer} ${outer} 0 ${large} 1 ${ox2} ${oy2}Z`;
  }
  const [ix1, iy1] = polar(inner, start);
  const [ix2, iy2] = polar(inner, end);
  return `M${ix1} ${iy1}L${ox1} ${oy1}A${outer} ${outer} 0 ${large} 1 ${ox2} ${oy2}L${ix2} ${iy2}A${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1}Z`;
}

interface HoveredCell {
  ring: number;
  sector: number;
}

/**
 * Which side the tooltip opens on. The first map opens right and the last opens left so the
 * tooltip stays inside the chart; a middle (or only) map opens away from the hovered side.
 */
type TooltipSide = 'right' | 'left' | 'auto';

function tooltipSideOf(index: number, count: number): TooltipSide {
  if (count < 2) return 'auto';
  if (index === 0) return 'right';
  return index === count - 1 ? 'left' : 'auto';
}

interface HeatmapMapProps {
  map: RadialHeatmapMap;
  tooltipSide: TooltipSide;
  bins: readonly number[];
  hovered: HoveredCell | null;
  onHover: (cell: HoveredCell | null) => void;
  geometry: MapGeometry;
  detail: boolean;
}

function HeatmapMap({
  map,
  tooltipSide,
  bins,
  hovered,
  onHover,
  geometry,
  detail,
}: HeatmapMapProps) {
  const { radii } = geometry;
  const outerRadius = radii[radii.length - 1];
  const viewBox = `${-geometry.plotWidth / 2} ${-geometry.centerY} ${geometry.plotWidth} ${geometry.plotHeight}`;
  const sectors = map.cells[0]?.length ?? 0;
  const max = Math.max(0, ...map.cells.flat());
  const title = `${map.label} · ${formatCount(map.total)}건`;
  const sectorNames = Array.from({ length: sectors }, (_, s) => sectorName(s, sectors));
  const ringNames = map.cells.map((_, r) => binName(r, bins));
  const cells = map.cells.flatMap((ring, r) =>
    ring.map((count, s) => ({
      id: `${ringNames[r]} ${sectorNames[s]}`,
      ring: r,
      sector: s,
      count,
    })),
  );
  const tooltip = (() => {
    if (!hovered) return null;
    const count = map.cells[hovered.ring]?.[hovered.sector] ?? 0;
    const inner = hovered.ring === 0 ? 0 : radii[hovered.ring - 1];
    const step = (2 * Math.PI) / sectors;
    const [cx, cy] = polar((inner + radii[hovered.ring]) / 2, hovered.sector * step);
    const onLeft = tooltipSide === 'auto' ? cx > 0 : tooltipSide === 'left';
    const color = LEVEL_COLORS[levelOf(count, max)];
    const share = map.total > 0 ? (count / map.total) * 100 : 0;
    return (
      <foreignObject
        x={onLeft ? cx - TOOLTIP_OFFSET - TOOLTIP_WIDTH : cx + TOOLTIP_OFFSET}
        y={cy - TOOLTIP_OFFSET * 2}
        width={TOOLTIP_WIDTH}
        height={TOOLTIP_HEIGHT}
        className="pointer-events-none overflow-visible"
      >
        <div className={cn('flex', onLeft && 'justify-end')}>
          <ChartTooltipContent
            title={`${sectorName(hovered.sector, sectors)} · ${binName(hovered.ring, bins)}`}
            rows={[
              {
                key: 'count',
                label: '횟수',
                value: `${formatCount(count)}건`,
                color,
                marker: 'bar',
              },
              {
                key: 'share',
                label: '비율',
                value: `${share.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}%`,
                color,
                marker: 'bar',
              },
            ]}
          />
        </div>
      </foreignObject>
    );
  })();
  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-1 flex-col items-center',
        detail ? 'gap-ak-6' : 'gap-ak-8',
        hovered && 'z-10',
      )}
    >
      <p className="text-ak-label-s-strong text-ak-text-primary">{title}</p>
      <svg
        width="100%"
        height={geometry.plotHeight}
        viewBox={viewBox}
        aria-hidden
        className="overflow-visible"
        onMouseLeave={() => onHover(null)}
      >
        {cells.map((cell) => (
          <path
            key={cell.id}
            d={cellPath(cell.ring, cell.sector, sectors, radii)}
            fill={LEVEL_COLORS[levelOf(cell.count, max)]}
            stroke={COLOR.bg.surface}
            strokeWidth={STROKE.icon}
            onMouseEnter={() => onHover({ ring: cell.ring, sector: cell.sector })}
          />
        ))}
        {radii.map((radius) => (
          <circle
            key={radius}
            // Figma ring: viz/axis/grid 0.5 stroked inside the ring radius.
            r={radius - BORDER_WIDTH.thin / 4}
            fill="none"
            stroke={DATAVIZ.axis.grid}
            strokeWidth={BORDER_WIDTH.thin / 2}
            data-part="ring"
            className="pointer-events-none"
          />
        ))}
        <circle
          r={ENTRANCE_RADIUS}
          fill={COLOR.text.primary}
          stroke={COLOR.bg.surface}
          strokeWidth={ENTRANCE_RING}
          className="pointer-events-none"
        />
        <g className="pointer-events-none fill-ak-viz-axis-label text-ak-caption">
          <text
            y={-outerRadius - SPACE['2'] - HALF_LINE}
            textAnchor="middle"
            dominantBaseline="central"
          >
            북
          </text>
          <text
            y={outerRadius + SPACE['2'] + HALF_LINE}
            textAnchor="middle"
            dominantBaseline="central"
          >
            남
          </text>
          {/* 서·동 are 6 out, 북·남 2 (Figma). */}
          <text x={-outerRadius - SPACE['6']} textAnchor="end" dominantBaseline="central">
            서
          </text>
          <text x={outerRadius + SPACE['6']} dominantBaseline="central">
            동
          </text>
        </g>
        {tooltip}
      </svg>
      <p className="text-ak-caption text-ak-text-secondary">
        {bins[bins.length - 1]}블록 이상 {map.outsideText}
      </p>
      {/* sr-only on the wrapper, not the table: a table ignores width 1px and overflow hidden
          (it grows to its content), so it stuck out of the page and made it scroll sideways. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">거리</th>
              {sectorNames.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ringNames.map((ringName, r) => (
              <tr key={ringName}>
                <th scope="row">{ringName}</th>
                {cells
                  .filter((cell) => cell.ring === r)
                  .map((cell) => (
                    <td key={cell.id}>{formatCount(cell.count)}건</td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- two periods (Figma Chart / 기간 비교 / 방사형 히트맵 3×2 1451:12441) ----------

/** Rings 21 apart (Figma ring frames 42 · 84 · 126 · 168), centered in a 168 square. */
const COMPARE_RADII = [21, 42, 63, 84] as const;
const COMPARE_SIZE = 168;
/** Scale swatches 35 × 10, 1 apart (Figma scale 1–7), the end ones radius/xs. */
const SWATCH_WIDTH = 35;
const SWATCH_HEIGHT = 10;
const SWATCH_PITCH = SWATCH_WIDTH + BORDER_WIDTH.thin;
/** Scale labels: AK/Caption, their 18 line box 3 under the swatches (Figma 246 → 259). */
const SCALE_LABEL_TOP = SWATCH_HEIGHT + 3;
const SCALE_HEIGHT = SCALE_LABEL_TOP + TYPOGRAPHY.caption.lineHeight;

const DIFF_LEVELS = 3;
const DECREASE = [DATAVIZ.change.decrease1, DATAVIZ.change.decrease2, DATAVIZ.change.decrease3];
const INCREASE = [DATAVIZ.change.increase1, DATAVIZ.change.increase2, DATAVIZ.change.increase3];

/** −1,270 with a real minus, +40 with a plus, 0 bare. */
export function formatSigned(value: number): string {
  if (value === 0) return '0';
  return `${value > 0 ? '+' : '−'}${formatCount(Math.abs(value))}`;
}

/** Level of A − B: 0 = no change, ±1–3 = thirds of the largest change in the map (ceil). */
function diffLevel(diff: number, max: number): number {
  if (diff === 0 || max <= 0) return 0;
  const level = Math.min(DIFF_LEVELS, Math.max(1, Math.ceil((Math.abs(diff) / max) * DIFF_LEVELS)));
  return diff > 0 ? level : -level;
}

const diffColor = (level: number) => {
  if (level === 0) return DATAVIZ.change.none;
  return level > 0 ? INCREASE[level - 1] : DECREASE[-level - 1];
};

interface ScaleStep {
  key: string;
  color: string;
  /** The empty step (track / no change) gets a 1px border/subtle outline. */
  outlined: boolean;
}

interface ScaleLabel {
  /** x in the scale's svg. */
  x: number;
  text: string;
}

interface ScaleSpec {
  steps: ScaleStep[];
  labels: ScaleLabel[];
}

/** Only the levels a map can reach; 1 when its counts are whole numbers under the step count. */
function reachable(max: number, levels: number, levelAt: (value: number) => number): number[] {
  if (max <= 0) return [];
  if (max > levels) return Array.from({ length: levels }, (_, i) => i + 1);
  return [...new Set(Array.from({ length: max }, (_, i) => levelAt(i + 1)))];
}

/**
 * The view's scale (Figma scale 1–7): viz/track for 0, then seq-teal by sixths of the map's
 * maximum (levelOf). "0" under the first swatch, each boundary labeled with its upper bound. A
 * map whose counts are a few whole numbers (사망 0–3) shows only the reachable steps, each
 * labeled with its count under it.
 */
function countScale(max: number): ScaleSpec {
  const levels = reachable(max, LEVELS, (value) => levelOf(value, max));
  const steps: ScaleStep[] = [
    { key: 'track', color: DATAVIZ.track, outlined: true },
    ...levels.map((level) => ({
      key: `level${level}`,
      color: LEVEL_COLORS[level],
      outlined: false,
    })),
  ];
  const center = (i: number) => i * SWATCH_PITCH + SWATCH_WIDTH / 2;
  if (max <= LEVELS) {
    return {
      steps,
      labels: steps.map((_, i) => ({ x: center(i), text: formatCount(i) })),
    };
  }
  return {
    steps,
    labels: [
      { x: center(0), text: '0' },
      ...levels.slice(0, -1).map((level, i) => ({
        x: (i + 2) * SWATCH_PITCH - BORDER_WIDTH.thin / 2,
        text: formatCount(Math.round((max * level) / LEVELS)),
      })),
    ],
  };
}

/**
 * The A − B scale (Figma scale 1–7 under the maps): decrease-3 … 1, change/none, increase-1 … 3
 * by thirds of the largest change. "0" under the middle swatch, the inner boundaries with their
 * signed values; a few whole numbers (사망 ±1) show only the reachable steps, labeled under them.
 */
function diffScale(max: number): ScaleSpec {
  const levels = reachable(max, DIFF_LEVELS, (value) => diffLevel(value, max));
  const steps: ScaleStep[] = [
    ...[...levels].reverse().map((level) => ({
      key: `down${level}`,
      color: diffColor(-level),
      outlined: false,
    })),
    { key: 'none', color: DATAVIZ.change.none, outlined: true },
    ...levels.map((level) => ({ key: `up${level}`, color: diffColor(level), outlined: false })),
  ];
  const center = (i: number) => i * SWATCH_PITCH + SWATCH_WIDTH / 2;
  const middle = levels.length;
  if (max <= DIFF_LEVELS) {
    return {
      steps,
      labels: steps.map((_, i) => ({ x: center(i), text: formatSigned(i - middle) })),
    };
  }
  const bound = (level: number) => Math.round((max * level) / DIFF_LEVELS);
  const edge = (i: number) => i * SWATCH_PITCH - BORDER_WIDTH.thin / 2;
  return {
    steps,
    labels: [
      // Boundaries between the decrease steps, 0 in the middle, between the increase steps.
      ...levels.slice(0, -1).map((level) => ({
        x: edge(middle - level),
        text: formatSigned(-bound(level)),
      })),
      { x: center(middle), text: '0' },
      ...levels.slice(0, -1).map((level) => ({
        x: edge(middle + 1 + level),
        text: formatSigned(bound(level)),
      })),
    ],
  };
}

function ScaleBar({ spec, label }: { spec: ScaleSpec; label: string }) {
  const width = spec.steps.length * SWATCH_PITCH - BORDER_WIDTH.thin;
  const half = BORDER_WIDTH.thin / 2;
  return (
    <svg
      width={width}
      height={SCALE_HEIGHT}
      className="overflow-visible"
      role="img"
      aria-label={label}
      data-part="scale"
    >
      {spec.steps.map((step, i) => (
        <rect
          key={step.key}
          x={i * SWATCH_PITCH + (step.outlined ? half : 0)}
          y={step.outlined ? half : 0}
          width={SWATCH_WIDTH - (step.outlined ? BORDER_WIDTH.thin : 0)}
          height={SWATCH_HEIGHT - (step.outlined ? BORDER_WIDTH.thin : 0)}
          rx={i === 0 || i === spec.steps.length - 1 ? RADIUS.xs : 0}
          fill={step.color}
          stroke={step.outlined ? COLOR.border.subtle : undefined}
          strokeWidth={step.outlined ? BORDER_WIDTH.thin : undefined}
          data-part="swatch"
        />
      ))}
      {spec.labels.map((item) => (
        <text
          key={`${item.text}-${String(item.x)}`}
          x={item.x}
          y={SCALE_LABEL_TOP + CHART_GEOMETRY.captionHalfLine}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-ak-text-secondary text-ak-caption"
        >
          {item.text}
        </text>
      ))}
    </svg>
  );
}

interface CompareMapPlotProps {
  map: RadialHeatmapMap;
  /** The cell's fill. */
  colorOf: (ring: number, sector: number) => string;
  /** Tooltip rows of a hovered cell. */
  rowsOf: (ring: number, sector: number) => ChartTooltipRowLike[];
  bins: readonly number[];
  tooltipSide: TooltipSide;
}

interface ChartTooltipRowLike {
  key: string;
  label: string;
  value: string;
  color: string;
}

/** One 168 map: cells, rings, the entrance; hovering a cell shows its rows. */
function CompareMapPlot({ map, colorOf, rowsOf, bins, tooltipSide }: CompareMapPlotProps) {
  const [hovered, setHovered] = useState<HoveredCell | null>(null);
  const sectors = map.cells[0]?.length ?? 0;
  const half = COMPARE_SIZE / 2;
  const tooltip = (() => {
    if (!hovered) return null;
    const inner = hovered.ring === 0 ? 0 : COMPARE_RADII[hovered.ring - 1];
    const step = (2 * Math.PI) / sectors;
    const [cx, cy] = polar((inner + COMPARE_RADII[hovered.ring]) / 2, hovered.sector * step);
    const onLeft = tooltipSide === 'auto' ? cx > 0 : tooltipSide === 'left';
    return (
      <foreignObject
        x={onLeft ? cx - TOOLTIP_OFFSET - TOOLTIP_WIDTH : cx + TOOLTIP_OFFSET}
        y={cy - TOOLTIP_OFFSET * 2}
        width={TOOLTIP_WIDTH}
        height={TOOLTIP_HEIGHT + SPACE['32']}
        className="pointer-events-none overflow-visible"
      >
        <div className={cn('flex', onLeft && 'justify-end')}>
          <ChartTooltipContent
            title={`${sectorName(hovered.sector, sectors)} · ${binName(hovered.ring, bins)}`}
            rows={rowsOf(hovered.ring, hovered.sector).map((row) => ({ ...row, marker: 'bar' }))}
          />
        </div>
      </foreignObject>
    );
  })();
  return (
    <svg
      width={COMPARE_SIZE}
      height={COMPARE_SIZE}
      viewBox={`${-half} ${-half} ${COMPARE_SIZE} ${COMPARE_SIZE}`}
      aria-hidden
      className={cn('block shrink-0 overflow-visible', hovered && 'relative z-10')}
      onMouseLeave={() => setHovered(null)}
      data-part="map"
    >
      {map.cells.flatMap((ring, r) =>
        ring.map((_, sector) => (
          <path
            key={`${String(r)}-${String(sector)}`}
            d={cellPath(r, sector, sectors, COMPARE_RADII)}
            fill={colorOf(r, sector)}
            stroke={COLOR.bg.surface}
            strokeWidth={STROKE.icon}
            data-part="cell"
            onMouseEnter={() => setHovered({ ring: r, sector })}
          />
        )),
      )}
      {COMPARE_RADII.map((radius) => (
        <circle
          key={radius}
          r={radius - BORDER_WIDTH.thin / 4}
          fill="none"
          stroke={DATAVIZ.axis.grid}
          strokeWidth={BORDER_WIDTH.thin / 2}
          className="pointer-events-none"
        />
      ))}
      <circle
        r={ENTRANCE_RADIUS}
        fill={COLOR.text.primary}
        stroke={COLOR.bg.surface}
        strokeWidth={ENTRANCE_RING}
        className="pointer-events-none"
      />
      {tooltip}
    </svg>
  );
}

interface PeriodHeadProps {
  period: 'A' | 'B';
  head: RadialHeatmapPeriodHead;
}

/**
 * Row head (Figma Letter A · B 24 × 24, radius/sm): the letter, "조회 기간" · "비교 기간"
 * (AK/Label/M-Strong), the dates (AK/Body/S) and what the row shows (AK/Caption).
 */
function PeriodHead({ period, head }: PeriodHeadProps) {
  return (
    <th
      scope="row"
      className={cn(
        // Figma: 140 wide, 16 in; the letter 84 (A, 83 inside the box's top line) · 72 (B, the
        // row line included) under the row's top.
        'w-35 border-r-(length:--ak-border-width-thin) border-ak-border-subtle pl-ak-16 text-left align-top font-normal',
        // B's head also carries the row's top line (1px), so 71 + 1 = 72.
        period === 'A' ? 'pt-21' : 'border-t-(length:--ak-border-width-thin) pt-17.75',
      )}
    >
      <div className="flex flex-col items-start gap-ak-2">
        <span
          aria-hidden
          data-slot="period-letter"
          className={cn(
            'mb-ak-6 flex size-ak-24 items-center justify-center rounded-sm text-ak-label-s-strong',
            period === 'A'
              ? 'bg-ak-viz-period-current text-ak-text-on-action'
              : 'border-(length:--ak-border-width-thin) border-ak-viz-period-compare-ink bg-ak-bg-surface text-ak-viz-period-compare-text',
          )}
        >
          {period}
        </span>
        <span className="text-ak-label-m-strong whitespace-nowrap text-ak-text-primary">
          {period === 'A' ? '조회 기간' : '비교 기간'}
        </span>
        <span className="text-ak-body-s whitespace-nowrap text-ak-text-secondary">
          {head.dates}
        </span>
        <span className="text-ak-caption whitespace-nowrap text-ak-text-secondary">
          {head.note}
        </span>
      </div>
    </th>
  );
}

interface CompareMapsProps {
  label: string;
  maps: readonly RadialHeatmapMap[];
  compareMaps: readonly RadialHeatmapMap[];
  bins: readonly number[];
  periodHeads: { view: RadialHeatmapPeriodHead; compare: RadialHeatmapPeriodHead };
  className?: string;
}

/**
 * Figma 1451:12441: a 1px border/subtle box (radius/md) of 3 columns (이동 · 교전 시작 · 사망)
 * and 2 rows. Top: the view's counts in seq-teal (scale per map). Bottom: A − B of each cell in
 * change/decrease · none · increase, the map's total change over it. Under the box: what the
 * two colors mean.
 */
function CompareMaps({ label, maps, compareMaps, bins, periodHeads, className }: CompareMapsProps) {
  const pairs = maps.map((map, i) => ({ map, compare: compareMaps[i] }));
  const cellOf = (map: RadialHeatmapMap | undefined, ring: number, sector: number) =>
    map?.cells[ring]?.[sector] ?? 0;
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn('flex w-full flex-col gap-ak-12', className)}
    >
      <div className="overflow-hidden rounded-md border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface">
        {/* Separate borders: each line belongs to one cell, so the rows keep Figma's 292 · 274. */}
        <table className="w-full border-separate border-spacing-0" data-layout="compare">
          <caption className="sr-only">{label}</caption>
          <tbody>
            <tr>
              <PeriodHead period="A" head={periodHeads.view} />
              {pairs.map(({ map }, i) => {
                const max = Math.max(0, ...map.cells.flat());
                return (
                  <td
                    key={map.key}
                    className={cn(
                      // Figma: the title 9 under the box's top line, the scale labels 15 over
                      // the row line (291 inside the box's 1px border).
                      'pt-2.25 pb-3.75 align-top',
                      i > 0 && 'border-l-(length:--ak-border-width-thin) border-ak-border-subtle',
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-ak-label-m-strong text-ak-text-primary">
                        {map.label}
                      </span>
                      <span className="text-ak-caption text-ak-text-secondary">
                        {`${formatCount(map.total)}건`}
                      </span>
                      <div className="mt-ak-12 mb-4.5">
                        <CompareMapPlot
                          map={map}
                          bins={bins}
                          tooltipSide={tooltipSideOf(i, pairs.length)}
                          colorOf={(ring, sector) =>
                            LEVEL_COLORS[levelOf(cellOf(map, ring, sector), max)]
                          }
                          rowsOf={(ring, sector) => [
                            {
                              key: 'a',
                              label: '조회 A',
                              value: `${formatCount(cellOf(map, ring, sector))}건`,
                              color: LEVEL_COLORS[levelOf(cellOf(map, ring, sector), max)],
                            },
                          ]}
                        />
                      </div>
                      <ScaleBar spec={countScale(max)} label={`${map.label} 색 눈금`} />
                    </div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <PeriodHead period="B" head={periodHeads.compare} />
              {pairs.map(({ map, compare }, i) => {
                const diffOf = (ring: number, sector: number) =>
                  cellOf(map, ring, sector) - cellOf(compare, ring, sector);
                const max = Math.max(
                  0,
                  ...map.cells.flatMap((ring, r) =>
                    ring.map((_, sector) => Math.abs(diffOf(r, sector))),
                  ),
                );
                const total = map.total - (compare?.total ?? 0);
                return (
                  <td
                    key={map.key}
                    className={cn(
                      // The row's 1px top line, 9 to the total (Figma 292 → 302), the scale
                      // labels 14 over the box's bottom line (273 with the line).
                      'border-t-(length:--ak-border-width-thin) border-ak-border-subtle pt-2.25 pb-3.5 align-top',
                      i > 0 && 'border-l-(length:--ak-border-width-thin) border-ak-border-subtle',
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span
                        data-part="diff-total"
                        className={cn(
                          'text-ak-label-m-strong',
                          total > 0 && 'text-ak-viz-change-increase-3',
                          total < 0 && 'text-ak-viz-change-decrease-3',
                          total === 0 && 'text-ak-text-primary',
                        )}
                      >
                        {`전체 ${formatSigned(total)}건`}
                        <span className="sr-only">{` · ${map.label} 조회 − 비교`}</span>
                      </span>
                      <div className="mt-ak-12 mb-4.5">
                        <CompareMapPlot
                          map={map}
                          bins={bins}
                          tooltipSide={tooltipSideOf(i, pairs.length)}
                          colorOf={(ring, sector) =>
                            diffColor(diffLevel(diffOf(ring, sector), max))
                          }
                          rowsOf={(ring, sector) => [
                            {
                              key: 'a',
                              label: '조회 A',
                              value: `${formatCount(cellOf(map, ring, sector))}건`,
                              color: DATAVIZ.period.current,
                            },
                            {
                              key: 'b',
                              label: '비교 B',
                              value: `${formatCount(cellOf(compare, ring, sector))}건`,
                              color: DATAVIZ.period.compareInk,
                            },
                            {
                              key: 'diff',
                              label: 'A − B',
                              value: `${formatSigned(diffOf(ring, sector))}건`,
                              color: diffColor(diffLevel(diffOf(ring, sector), max)),
                            },
                          ]}
                        />
                      </div>
                      <ScaleBar spec={diffScale(max)} label={`${map.label} 증감 색 눈금`} />
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      {/* Figma Scale note 1451:12430: swatches 12, radius/xs, 6 to the label, items 16 apart. */}
      <div className="flex flex-wrap items-center gap-x-ak-16 gap-y-ak-8 text-ak-caption text-ak-text-secondary">
        <span className="inline-flex items-center gap-ak-6">
          <span aria-hidden className="size-ak-12 rounded-xs bg-ak-viz-change-increase-2" />
          {'증가 A > B'}
        </span>
        <span className="inline-flex items-center gap-ak-6">
          <span aria-hidden className="size-ak-12 rounded-xs bg-ak-viz-change-decrease-2" />
          {'감소 A < B'}
        </span>
        <span className="inline-flex items-center gap-ak-6">
          <span
            aria-hidden
            className="size-ak-12 rounded-xs border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-viz-change-none"
          />
          변화 없음
        </span>
        <span>색이 진할수록 차이가 큼</span>
      </div>
      {/* Screen readers: each map's counts per cell, both periods (the svgs are hidden). */}
      <div className="sr-only">
        {pairs.map(({ map, compare }) => (
          <table key={map.key}>
            <caption>{`${map.label} · 조회 A 건수와 A − B`}</caption>
            <tbody>
              {map.cells.map((ring, r) => (
                <tr key={binName(r, bins)}>
                  <th scope="row">{binName(r, bins)}</th>
                  {ring.map((count, sector) => (
                    <td key={sectorName(sector, ring.length)}>
                      {`${sectorName(sector, ring.length)} ${formatCount(count)}건, ${formatSigned(count - cellOf(compare, r, sector))}`}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </div>
  );
}

const SCALE_STEPS = [
  'bg-ak-viz-seq-teal-1',
  'bg-ak-viz-seq-teal-2',
  'bg-ak-viz-seq-teal-3',
  'bg-ak-viz-seq-teal-4',
  'bg-ak-viz-seq-teal-5',
  'bg-ak-viz-seq-teal-6',
] as const;

/**
 * Figma Chart / 공간과 매트릭스 / 방사형 히트맵 (326:1924): maps around the dungeon entrance,
 * direction sectors (12 × 30°, north centered) × distance rings, each cell shaded by its count in
 * six steps of that map's own maximum (seq-teal 1–6, 0 = viz/track). Maps share rings and
 * sectors; only the scale differs. Hovering a cell shows direction · distance · count · share; a
 * hidden table gives screen readers the counts.
 */
export function RadialHeatmap({
  label,
  maps,
  distanceBins = DEFAULT_BINS,
  scopeText,
  className,
  layout = 'compact',
  compareMaps,
  periodHeads,
}: RadialHeatmapProps) {
  const detail = layout === 'detail';
  const geometry = detail ? DETAIL : COMPACT;
  const [hovered, setHovered] = useState<{ map: string; cell: HoveredCell } | null>(null);
  if (maps.length === 0) {
    return (
      <div role="figure" aria-label={label} className={cn('w-full', className)}>
        <EmptyState height={PLOT_HEIGHT} />
      </div>
    );
  }
  const bins = distanceBins.slice(0, RING_COUNT);
  if (compareMaps && periodHeads) {
    return (
      <CompareMaps
        label={label}
        maps={maps}
        compareMaps={compareMaps}
        bins={bins}
        periodHeads={periodHeads}
        className={className}
      />
    );
  }
  return (
    <div
      role="figure"
      aria-label={label}
      className={cn(
        'flex w-full flex-col font-sans',
        detail ? 'gap-ak-12' : 'gap-ak-16',
        className,
      )}
    >
      <div className={cn('flex', detail ? 'gap-ak-12' : 'gap-ak-16')}>
        {maps.map((map, i) => (
          <HeatmapMap
            key={map.key}
            map={map}
            tooltipSide={tooltipSideOf(i, maps.length)}
            bins={bins}
            hovered={hovered?.map === map.key ? hovered.cell : null}
            onHover={(cell) => setHovered(cell ? { map: map.key, cell } : null)}
            geometry={geometry}
            detail={detail}
          />
        ))}
      </div>
      {/* Scale legend: swatches 24×12, 4 apart. */}
      <div className="flex items-center gap-ak-4 text-ak-caption text-ak-text-secondary">
        <span>없음</span>
        <span className="h-ak-12 w-ak-24 bg-ak-viz-track" data-part="swatch" />
        {SCALE_STEPS.map((step) => (
          <span key={step} className={cn('h-ak-12 w-ak-24', step)} data-part="swatch" />
        ))}
        <span>{scopeText ? `많음 · ${scopeText}` : '많음'}</span>
      </div>
    </div>
  );
}
