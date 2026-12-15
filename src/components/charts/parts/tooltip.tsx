'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import {
  DefaultZIndexes,
  Tooltip,
  ZIndexLayer,
  usePlotArea,
  useXAxisDomain,
  useYAxisDomain,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';

import { createPortal } from 'react-dom';

import { Marker, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';
import { BORDER_WIDTH, DATAVIZ } from '@/styles/tokens';

import { formatCount, vizTextClass } from './chart-config';
import { useChartConfig, useChartContainerPointer, useChartTooltipLayer } from './chart-container';
import { placeTooltipBox, useChartPointer, type TooltipPoint } from './tooltip-position';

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
        'pointer-events-none flex w-fit flex-col gap-ak-8 rounded-md border border-ak-border-subtle bg-ak-bg-surface px-ak-16 py-ak-12 shadow-ak-elevation-1',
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

/**
 * Order of the tooltip rows. 'series' (default): as recharts lists the series, the order they are
 * drawn in. 'config': the ChartContainer config's order, for charts that draw B under A (B first)
 * but list each metric A then B (막대+선: 교전 수 A · B, 사망 A · B).
 */
export type ChartTooltipRowOrder = 'series' | 'config';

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
  /** Top of the plot in svg pixels: the keyboard anchor's height (no pointer to follow). */
  plotTop: number;
}

/**
 * A pointer-move handler that runs the current place function at most once a frame
 * (requestAnimationFrame), so a burst of moves places the box once.
 */
function usePlaceOnMove(placeRef: RefObject<(() => void) | undefined>) {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      placeRef.current?.();
    });
  }, [placeRef]);
}

/** Shown for a missing value: no data is not 0. */
export const MISSING = '–';

/**
 * Puts the tooltip inside the tooltip layer (the whole ChartContainer) with the shared rule
 * (placeTooltipBox): 12 right of and above the pointer, flipped at the container's edges. With
 * the keyboard (no pointer over the chart) it goes by the active point instead: the active x at
 * the plot top. Returns the offset of the content in layer pixels.
 */
function placeTooltip(
  content: HTMLElement,
  { layer, anchor, plotTop }: TooltipPlacement,
  coordinate: { x: number },
  pointer: TooltipPoint | null,
): TooltipPoint | undefined {
  const svg = anchor.current?.ownerSVGElement;
  if (!svg) return undefined;
  const box = layer.getBoundingClientRect();
  const plot = svg.getBoundingClientRect();
  const point = pointer ?? {
    x: plot.left - box.left + coordinate.x,
    y: plot.top - box.top + plotTop,
  };
  return placeTooltipBox(
    point,
    { width: content.offsetWidth, height: content.offsetHeight },
    { width: box.width, height: box.height },
  );
}

type ChartTooltipAdapterProps = TooltipFormatters &
  Partial<TooltipContentProps> & { placement?: TooltipPlacement; rowOrder?: ChartTooltipRowOrder };

// recharts clones this element with active, payload, label and coordinate.
function ChartTooltipAdapter({
  active,
  payload,
  label,
  coordinate,
  placement,
  formatTitle = (value) => (value == null ? null : String(value)),
  formatValue = formatCount,
  rowOrder = 'series',
}: ChartTooltipAdapterProps) {
  const config = useChartConfig();
  const contentRef = useRef<HTMLDivElement>(null);
  const x = coordinate?.x;
  // Follows the pointer across the container: recharts re-renders only when the date changes, so
  // each pointer move places the box again (through placeRef, set after render).
  const placeRef = useRef<() => void>(undefined);
  const onPointerMove = usePlaceOnMove(placeRef);
  const moved = useChartPointer(placement?.layer.parentElement ?? null, onPointerMove);
  const tracked = useChartContainerPointer();
  // After every render (rows and size change with the hovered x), and when the plot scrolls.
  // A closed tooltip (an inactive small multiple) keeps no place, so moves only place the open one.
  useLayoutEffect(() => {
    placeRef.current = undefined;
    const content = contentRef.current;
    if (!content || !placement || x == null) return undefined;
    // The offset goes into CSS variables that the content's translate classes read.
    const place = () => {
      const offset = placeTooltip(
        content,
        placement,
        { x },
        moved.current ?? tracked?.current ?? null,
      );
      if (!offset) return;
      content.style.setProperty('--ak-tooltip-x', `${offset.x}px`);
      content.style.setProperty('--ak-tooltip-y', `${offset.y}px`);
    };
    placeRef.current = place;
    place();
    const root = placement.layer.parentElement;
    root?.addEventListener('scroll', place, { capture: true, passive: true });
    return () => {
      placeRef.current = undefined;
      root?.removeEventListener('scroll', place, { capture: true });
    };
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
  // One row per data key: a hidden carrier of a key already listed (e.g. the single-period value
  // line kept for its labels) does not repeat it.
  const unique = rows.filter((row, i) => rows.findIndex((other) => other.key === row.key) === i);
  if (rowOrder === 'config') {
    // Keys missing from the config keep their place after the configured ones (stable sort).
    const order = Object.keys(config);
    const rank = (key: string) => {
      const index = order.indexOf(key);
      return index < 0 ? order.length : index;
    };
    unique.sort((p, q) => rank(p.key) - rank(q.key));
  }
  return (
    <ChartTooltipContent
      ref={contentRef}
      title={formatTitle(label)}
      rows={unique}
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
    /** Row order (default 'series'); 'config' lists each metric A then B. */
    rowOrder?: ChartTooltipRowOrder;
  };

/** Top of the plot area in svg pixels (inside the chart margin). */
function usePlotTop(): number {
  return usePlotArea()?.y ?? 0;
}

/**
 * recharts Tooltip with the Figma Data tooltip as content. Labels, colors and markers come from
 * the ChartContainer config by data key; series with tooltipType="none" are left out. Opens on
 * hover and on keyboard focus (recharts accessibility layer). No animation.
 *
 * Inside a ChartContainer it renders into the container's tooltip layer (pointer-events none)
 * and follows the pointer by the shared rule (placeTooltipBox: 12 right of and above it, flipped
 * at the container's edges); with the keyboard it sits by the active point. A scrolling plot no
 * longer clips it. Outside a container recharts places it as usual.
 */
export function ChartTooltip({
  formatTitle,
  formatValue,
  cursor = 'line',
  rowOrder,
  ...props
}: ChartTooltipProps) {
  const layer = useChartTooltipLayer();
  const anchor = useRef<SVGGElement>(null);
  const plotTop = usePlotTop();
  const placement: TooltipPlacement | undefined = layer ? { layer, anchor, plotTop } : undefined;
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
            rowOrder={rowOrder}
          />
        }
        {...props}
      />
    </>
  );
}

interface ChartPointerTooltipProps {
  /**
   * The tooltip layer to render into: a pointer-events-none box over the whole chart (the
   * ChartContainer's, or a chart's own), whose parent is the bounds and gets the pointer events.
   */
  layer: HTMLElement;
  /** Before the first pointer move (or with the keyboard): the top center of this element. */
  target?: Element | null;
  /**
   * The pointer tracked over the chart before this tooltip opened (layer parent pixels). Default
   * the ChartContainer's; a chart with its own layer passes its own (useChartPointer).
   */
  pointer?: RefObject<TooltipPoint | null> | null;
  /** The tooltip box, e.g. <ChartTooltipContent /> or <ChartValueTooltipContent />. */
  children: ReactNode;
}

/**
 * A tooltip for marks drawn by hand (100% bar segments, sankey flows, heatmap cells), placed by
 * the same rule as ChartTooltip (placeTooltipBox): 12 right of and above the pointer, flipped at
 * the edges of the layer's parent. Rendered into the layer, so a plot's svg does not clip it.
 */
export function ChartPointerTooltip({
  layer,
  target,
  pointer: trackedPointer,
  children,
}: ChartPointerTooltipProps) {
  const containerPointer = useChartContainerPointer();
  const tracked = trackedPointer ?? containerPointer;
  const ref = useRef<HTMLDivElement>(null);
  const root = layer.parentElement;
  // Each pointer move places the box again (through placeRef, set after render).
  const placeRef = useRef<() => void>(undefined);
  const onPointerMove = usePlaceOnMove(placeRef);
  const moved = useChartPointer(root, onPointerMove);
  useLayoutEffect(() => {
    placeRef.current = undefined;
    const place = () => {
      const content = ref.current;
      if (!content || !root) return;
      const box = root.getBoundingClientRect();
      const rect = target?.getBoundingClientRect();
      const anchor =
        moved.current ??
        tracked?.current ??
        (rect ? { x: rect.left - box.left + rect.width / 2, y: rect.top - box.top } : null);
      if (!anchor) return;
      const { x, y } = placeTooltipBox(
        anchor,
        { width: content.offsetWidth, height: content.offsetHeight },
        { width: box.width, height: box.height },
      );
      content.style.setProperty('--ak-tooltip-x', `${x}px`);
      content.style.setProperty('--ak-tooltip-y', `${y}px`);
    };
    placeRef.current = place;
    place();
    return () => {
      placeRef.current = undefined;
    };
  });
  return createPortal(
    <div
      ref={ref}
      data-slot="chart-pointer-tooltip"
      className="pointer-events-none w-fit translate-x-(--ak-tooltip-x) translate-y-(--ak-tooltip-y)"
    >
      {children}
    </div>,
    layer,
  );
}
