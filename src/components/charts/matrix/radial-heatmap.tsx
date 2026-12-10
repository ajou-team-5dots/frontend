'use client';

import { useState } from 'react';

import { CHART_GEOMETRY, formatCount } from '@/components/charts/parts/chart-config';
import { ChartTooltipContent } from '@/components/charts/parts/tooltip';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, DATAVIZ, SPACE, STROKE } from '@/styles/tokens';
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
 * 0 = no records (viz/track), 1–6 = share of the map's own maximum in sixths (seq-blue 1–6),
 * ceil(v / max × 6), as dungeon.js polar (line 132).
 */
function levelOf(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(LEVELS, Math.max(1, Math.ceil((count / max) * LEVELS)));
}

const LEVEL_COLORS = [DATAVIZ.track, ...DATAVIZ.seqBlue] as const;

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

const SCALE_STEPS = [
  'bg-ak-viz-seq-blue-1',
  'bg-ak-viz-seq-blue-2',
  'bg-ak-viz-seq-blue-3',
  'bg-ak-viz-seq-blue-4',
  'bg-ak-viz-seq-blue-5',
  'bg-ak-viz-seq-blue-6',
] as const;

/**
 * Figma Chart / 공간과 매트릭스 / 방사형 히트맵 (326:1924): maps around the dungeon entrance,
 * direction sectors (12 × 30°, north centered) × distance rings, each cell shaded by its count in
 * six steps of that map's own maximum (seq-blue 1–6, 0 = viz/track). Maps share rings and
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
