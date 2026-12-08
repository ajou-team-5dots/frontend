'use client';

import { useLayoutEffect, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import {
  DefaultZIndexes,
  Tooltip,
  ZIndexLayer,
  useChartLayout,
  usePlotArea,
  useXAxisDomain,
  useYAxisDomain,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';

import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ, SPACE } from '@/styles/tokens';

import { formatCount, vizTextClass } from './chart-config';
import { useChartConfig, useChartTooltipLayer } from './chart-container';

/** One series row: marker, name, value (value may carry the raw count, e.g. "3.2% · 12/340"). */
export interface ChartTooltipRow {
  key: string;
  label: string;
  value: ReactNode;
  /** A DATAVIZ var. */
  color?: string;
  marker?: MarkerShape;
}

interface ChartTooltipContentProps {
  /** e.g. "11/12 · 교전 수". */
  title?: ReactNode;
  rows: readonly ChartTooltipRow[];
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Figma Tooltip Type=Data (292:289): every series at one x. bg/surface, 1px border/subtle,
 * radius/md, Elevation/1, padding 12×16, rows 8 apart. Row: Marker 12, name AK/Body/S
 * text/secondary, value AK/Label/S-Strong text/primary right-aligned (proportional figures, as
 * Figma draws them).
 */
export function ChartTooltipContent({ title, rows, className, ref }: ChartTooltipContentProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex w-fit flex-col gap-ak-8 rounded-md border border-ak-border-subtle bg-ak-bg-surface px-ak-16 py-ak-12 shadow-ak-elevation-1',
        className,
      )}
    >
      {title != null && (
        <p className="text-ak-label-s-strong whitespace-nowrap text-ak-text-secondary">{title}</p>
      )}
      {rows.map((row) => (
        <div key={row.key} className="flex h-ak-20 min-w-45 items-center gap-ak-6">
          <Marker
            shape={row.marker ?? 'circle'}
            className={row.color ? vizTextClass(row.color) : undefined}
          />
          <span className="flex-1 text-ak-body-s whitespace-nowrap text-ak-text-secondary">
            {row.label}
          </span>
          <span className="text-right text-ak-label-s-strong whitespace-nowrap text-ak-text-primary">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface TooltipFormatters {
  /** Title from the x value (category or date). Default: the value as is. */
  formatTitle?: (label: unknown) => ReactNode;
  /** Value text per series; gets the series key and the whole datum for raw counts. */
  formatValue?: (value: number, key: string, datum: unknown) => ReactNode;
}

/** Where the tooltip goes when it renders into the ChartContainer tooltip layer. */
interface TooltipPlacement {
  layer: HTMLElement;
  /** An element inside the chart svg, to find the svg (recharts coordinates are svg pixels). */
  anchor: RefObject<SVGGElement | null>;
  /** Half the hovered band's width: the tooltip sits beside the band, not over its bars. */
  halfBand: number;
  /** Top of the plot in svg pixels: the tooltip's top edge (Figma Tooltip anchor top 0). */
  plotTop: number;
}

/** Gap between the tooltip and the hovered guide or band (Figma Tooltip anchor ±8). */
const TOOLTIP_GAP = SPACE['8'];

/** Shown for a missing value: no data is not 0. */
export const MISSING = '–';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Puts the tooltip inside the tooltip layer (the whole ChartContainer), as Figma Chart Part /
 * Hover Target Kind=Column places it: top edge at the plot top, 8 right of the hovered guide
 * (Column right), or 8 left of it when the right side has no room (Column left, the last
 * dates). Bar charts keep it 8 beside the hovered band instead, so it never covers the bars. A
 * tooltip taller (or wider) than the container keeps its top (left) edge at the container's
 * and runs past the other edge; nothing in the chart clips it. Returns the offset of the
 * content in layer pixels.
 */
function placeTooltip(
  content: HTMLElement,
  { layer, anchor, halfBand, plotTop }: TooltipPlacement,
  coordinate: { x: number },
): { x: number; y: number } | undefined {
  const svg = anchor.current?.ownerSVGElement;
  if (!svg) return undefined;
  const box = layer.getBoundingClientRect();
  const plot = svg.getBoundingClientRect();
  const x = plot.left - box.left + coordinate.x;
  const top = plot.top - box.top + plotTop;
  const width = content.offsetWidth;
  const height = content.offsetHeight;
  const right = x + halfBand + TOOLTIP_GAP;
  const left = x - halfBand - TOOLTIP_GAP - width;
  let tx = right;
  if (right + width > box.width) tx = left >= 0 ? left : Math.max(0, box.width - width);
  const ty = height > box.height ? 0 : clamp(top, 0, box.height - height);
  return { x: tx, y: ty };
}

type ChartTooltipAdapterProps = TooltipFormatters &
  Partial<TooltipContentProps> & { placement?: TooltipPlacement };

// recharts clones this element with active, payload, label and coordinate.
function ChartTooltipAdapter({
  active,
  payload,
  label,
  coordinate,
  placement,
  formatTitle = (value) => (value == null ? null : String(value)),
  formatValue = formatCount,
}: ChartTooltipAdapterProps) {
  const config = useChartConfig();
  const contentRef = useRef<HTMLDivElement>(null);
  const x = coordinate?.x;
  // After every render (rows and size change with the hovered x), and when the plot scrolls.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || !placement || x == null) return undefined;
    // The offset goes into CSS variables that the content's translate classes read.
    const place = () => {
      const offset = placeTooltip(content, placement, { x });
      if (!offset) return;
      content.style.setProperty('--ak-tooltip-x', `${offset.x}px`);
      content.style.setProperty('--ak-tooltip-y', `${offset.y}px`);
    };
    place();
    const root = placement.layer.parentElement;
    root?.addEventListener('scroll', place, { capture: true, passive: true });
    return () => root?.removeEventListener('scroll', place, { capture: true });
  });
  if (!active || !payload?.length) return null;
  const rows = payload.flatMap((entry): ChartTooltipRow[] => {
    const key = String(entry.dataKey ?? entry.name ?? '');
    const series = config[key];
    // Series drawn with tooltipType="none" (helper lines, invisible carriers) get no row.
    if (entry.type === 'none') return [];
    // A missing value (no encounters that day) reads "–", never 0.
    if (entry.value != null && typeof entry.value !== 'number') return [];
    return [
      {
        key,
        label: series?.label ?? String(entry.name ?? key),
        value: entry.value == null ? MISSING : formatValue(entry.value, key, entry.payload),
        color: series?.color ?? (typeof entry.color === 'string' ? entry.color : undefined),
        marker: series?.marker,
      },
    ];
  });
  return (
    <ChartTooltipContent
      ref={contentRef}
      title={formatTitle(label)}
      rows={rows}
      className={
        placement ? 'translate-x-(--ak-tooltip-x) translate-y-(--ak-tooltip-y)' : undefined
      }
    />
  );
}

interface BandCursorProps {
  className?: string;
  // Filled in by recharts when it clones the cursor element. BarChart passes the band rectangle
  // (x, y, width, height); other charts (ComposedChart, LineChart) pass the plot box (top, left,
  // width, height) and the cursor line's two points.
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  top?: number;
  left?: number;
  points?: readonly { x: number; y: number }[];
}

/**
 * Band cursor: viz/track behind the hovered category. recharts only draws a band in BarChart;
 * elsewhere it hands over a line, so the band is rebuilt around that line from the category
 * width (plot size ÷ number of categories on the category axis).
 */
function BandCursorShape({
  className,
  x,
  y,
  width = 0,
  height = 0,
  top = 0,
  left = 0,
  points,
}: BandCursorProps) {
  const xDomain = useXAxisDomain();
  const yDomain = useYAxisDomain();
  if (x != null && y != null) {
    // BarChart: recharts already measured the band.
    return (
      <rect
        className={className}
        x={x}
        y={y}
        width={width}
        height={height}
        fill={DATAVIZ.track}
        pointerEvents="none"
      />
    );
  }
  const [from, to] = points ?? [];
  if (!from || !to) return null;
  const vertical = from.x === to.x; // a vertical cursor line: categories run along x
  const count = (vertical ? xDomain : yDomain)?.length ?? 0;
  if (count === 0) return null;
  const band = (vertical ? width : height) / count;
  return vertical ? (
    <rect
      className={className}
      x={from.x - band / 2}
      y={top}
      width={band}
      height={height}
      fill={DATAVIZ.track}
      pointerEvents="none"
    />
  ) : (
    <rect
      className={className}
      x={left}
      y={from.y - band / 2}
      width={width}
      height={band}
      fill={DATAVIZ.track}
      pointerEvents="none"
    />
  );
}

/**
 * recharts draws a non-BarChart cursor in the line-cursor layer (above bars and lines), where
 * the opaque band hid the hovered bars. The band always goes to the bar-cursor layer instead,
 * below the bars, as recharts does in BarChart.
 */
function BandCursor(props: BandCursorProps) {
  return (
    <ZIndexLayer zIndex={DefaultZIndexes.cursorRectangle}>
      <BandCursorShape {...props} />
    </ZIndexLayer>
  );
}

/**
 * Hover cursor. 'line': Figma Hover Target guide (1043:13816), a 1px viz/axis/baseline line at
 * the hovered x across the plot (line charts). 'band': viz/track band behind the hovered
 * category (not in Figma; kept for charts that use it). false: no guide, as Figma bar charts
 * ("Show guide" off). All override recharts' grey #ccc.
 */
export type ChartTooltipCursor = 'line' | 'band';

const CURSOR = {
  line: { stroke: DATAVIZ.axis.baseline, strokeWidth: BORDER_WIDTH.thin, fill: 'none' },
  band: <BandCursor />,
} as const;

type ChartTooltipProps = TooltipFormatters &
  Omit<TooltipProps, 'content' | 'ref' | 'cursor'> & {
    cursor?: ChartTooltipCursor | false;
    /**
     * Places the tooltip 8 beside the hovered category band rather than 8 beside its center,
     * so it never covers the bars. Default on with the band cursor; bar charts without a guide
     * (cursor false) turn it on.
     */
    besideBand?: boolean;
  };

/** Width of one category band along x (vertical bars), 0 for other layouts. */
function useBandWidth(): number {
  const layout = useChartLayout();
  const plot = usePlotArea();
  const count = useXAxisDomain()?.length ?? 0;
  if (layout !== 'horizontal' || !plot || count === 0) return 0;
  return plot.width / count;
}

/** Top of the plot area in svg pixels (inside the chart margin). */
function usePlotTop(): number {
  return usePlotArea()?.y ?? 0;
}

/**
 * recharts Tooltip with the Figma Data tooltip as content. Labels, colors and markers come from
 * the ChartContainer config by data key; series with tooltipType="none" are left out. Opens on
 * hover and on keyboard focus (recharts accessibility layer). No animation.
 *
 * Inside a ChartContainer it renders into the container's tooltip layer and stays inside the
 * container box (see placeTooltip), beside the band cursor rather than over the hovered bars.
 * A scrolling plot no longer clips it. Outside a container recharts places it as usual.
 */
export function ChartTooltip({
  formatTitle,
  formatValue,
  cursor = 'line',
  besideBand = cursor === 'band',
  ...props
}: ChartTooltipProps) {
  const layer = useChartTooltipLayer();
  const anchor = useRef<SVGGElement>(null);
  const bandWidth = useBandWidth();
  const plotTop = usePlotTop();
  const placement: TooltipPlacement | undefined = layer
    ? { layer, anchor, halfBand: besideBand ? bandWidth / 2 : 0, plotTop }
    : undefined;
  return (
    <>
      <g ref={anchor} />
      <Tooltip
        isAnimationActive={false}
        // Keep series without a value: their row reads "–" (no data is not 0).
        filterNull={false}
        cursor={cursor === false ? false : CURSOR[cursor]}
        portal={layer ?? undefined}
        content={
          <ChartTooltipAdapter
            formatTitle={formatTitle}
            formatValue={formatValue}
            placement={placement}
          />
        }
        {...props}
      />
    </>
  );
}
