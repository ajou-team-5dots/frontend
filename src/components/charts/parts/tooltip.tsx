'use client';

import { useLayoutEffect, useRef, type ReactNode, type Ref, type RefObject } from 'react';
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
import { BORDER_WIDTH, DATAVIZ, SPACE } from '@/styles/tokens';

import { formatCount, vizTextClass } from './chart-config';
import { useChartConfig, useChartContainerPointer, useChartTooltipLayer } from './chart-container';
import { placeTooltipBox, type ChartPointerTracker, type TooltipPoint } from './tooltip-position';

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
      data-slot="chart-tooltip"
      className={cn(
        'pointer-events-none flex w-fit flex-col gap-ak-8 rounded-md border border-ak-border-subtle bg-ak-bg-surface px-ak-16 py-ak-12 shadow-ak-elevation-1',
        className,
      )}
    >
      {title != null && (
        <p className="text-ak-label-s-strong whitespace-nowrap text-ak-text-secondary">{title}</p>
      )}
      {rows.map((row) => (
        <div
          key={row.key}
          data-slot="chart-tooltip-row"
          className="flex h-ak-20 min-w-45 items-center gap-ak-6"
        >
          <Marker
            shape={row.marker ?? 'circle'}
            className={row.color ? vizTextClass(row.color) : undefined}
          />
          <span
            data-slot="chart-tooltip-label"
            className="flex-1 text-ak-body-s whitespace-nowrap text-ak-text-secondary"
          >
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
  /**
   * 'pointer' (default, issue #91): by the pointer. 'column' (Figma Chart Part / Hover Target
   * Kind=Column, a bar chart without the guide): pinned to the active date's column, the box's
   * left 8 right of the column's middle and its top at the plot top (Column right), or its right
   * 8 left of the middle when it would run past the card (Column left). Keyboard focus opens it
   * at the same place.
   */
  mode: ChartTooltipAnchor;
}

/** Where a ChartTooltip box goes: by the pointer, or pinned to the active date's column. */
export type ChartTooltipAnchor = 'pointer' | 'column';

/** Column tooltips: 8 beside the column's middle (Figma Hover Target Tooltip anchor). */
const COLUMN_GAP = SPACE['8'];

/** Shown for a missing value: no data is not 0. */
export const MISSING = '–';

/**
 * The chart's svg: the anchor's own, or else the surface of the chart (`[data-slot="chart"]`)
 * the anchor or the layer sits in, so the box never stays unplaced at the layer's top left. Only
 * within that one chart: a ChartTooltipBounds layer spans several panels, and its first svg may
 * belong to another one.
 */
function chartSvg(anchor: RefObject<SVGGElement | null>, layer: HTMLElement) {
  return (
    anchor.current?.ownerSVGElement ??
    (anchor.current ?? layer)
      .closest('[data-slot="chart"]')
      ?.querySelector<SVGSVGElement>('svg.recharts-surface') ??
    null
  );
}

/** The chart's scroll region (ChartScroll), if it scrolls sideways. */
const scrollRegionOf = (svg: Element) => svg.closest<HTMLElement>('[role="region"]');

/** Visible x span of the plot in layer pixels: the scroll region's box within the layer. */
function visibleSpan(svg: Element, box: DOMRect) {
  const region = scrollRegionOf(svg)?.getBoundingClientRect();
  return {
    left: Math.max(0, (region?.left ?? box.left) - box.left),
    right: Math.min(box.width, (region?.right ?? box.right) - box.left),
  };
}

/**
 * Puts the tooltip inside the tooltip layer (the whole ChartContainer) with the shared rule
 * (placeTooltipBox): 12 right of and above the pointer, flipped at the container's edges. With
 * the keyboard (no pointer over the chart) it goes by the active point instead: the active x at
 * the plot top. Returns the offset of the content in layer pixels.
 */
function placeTooltip(
  content: HTMLElement,
  { layer, anchor, plotTop, mode }: TooltipPlacement,
  coordinate: { x: number },
  pointer: TooltipPoint | null,
): (TooltipPoint & { hidden?: boolean }) | undefined {
  const svg = chartSvg(anchor, layer);
  if (!svg) return undefined;
  const box = layer.getBoundingClientRect();
  const plot = svg.getBoundingClientRect();
  if (mode === 'column') {
    // The svg box already carries a scroll region's offset, so the box follows a scrolled column.
    const middle = plot.left - box.left + coordinate.x;
    const width = content.offsetWidth;
    const right = middle + COLUMN_GAP;
    const x = right + width > box.width ? middle - COLUMN_GAP - width : right;
    const y = plot.top - box.top + plotTop;
    const clamp = (value: number, room: number) => Math.max(0, Math.min(value, room));
    // A column scrolled out of sight (pointer held still, or the keyboard) hides the box rather
    // than pin it to the card's edge with a date nobody sees.
    const view = visibleSpan(svg, box);
    return {
      x: clamp(x, box.width - width),
      y: clamp(y, box.height - content.offsetHeight),
      hidden: middle < view.left || middle > view.right,
    };
  }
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

/**
 * Keyboard moves between dates (recharts focuses the svg): scrolls the region so an active
 * column out of sight comes to its middle. A pointer never scrolls it; its column is visible.
 */
function revealColumn(placement: TooltipPlacement, x: number) {
  const svg = chartSvg(placement.anchor, placement.layer);
  if (!svg || document.activeElement !== svg) return;
  const region = scrollRegionOf(svg);
  if (!region) return;
  const view = region.getBoundingClientRect();
  const middle = svg.getBoundingClientRect().left + x;
  if (middle >= view.left && middle <= view.right) return;
  region.scrollLeft += middle - (view.left + view.width / 2);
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
  // The container tracks the pointer; recharts re-renders only when the date changes, so the open
  // tooltip subscribes to pointer moves to place itself again. A closed one (an inactive small
  // multiple) does not subscribe.
  const tracker = useChartContainerPointer();
  const revealed = useRef<number | undefined>(undefined);
  // Column mode: the page scrolled or the window resized under a still pointer.
  const shifted = useRef(false);
  // After every render (rows and size change with the hovered x), and when the plot scrolls.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || !placement || x == null) return undefined;
    const column = placement.mode === 'column';
    if (column && revealed.current !== x) {
      revealed.current = x;
      revealColumn(placement, x);
    }
    // The offset goes into CSS variables that the content's translate classes read.
    const place = () => {
      const stale = tracker?.stale.current ?? false;
      if (!stale) shifted.current = false;
      const pointer = tracker?.pointer.current ?? null;
      const offset = placeTooltip(content, placement, { x }, pointer);
      // Hidden while stale (the page scrolled or resized under a still pointer; a column box
      // only then, not when its own plot scrolls), or while the pinned column is out of sight:
      // scrolled away under a still pointer, or with the keyboard. A pointer that just moved is
      // over the column's band, which may show while its middle is past the edge.
      const away = offset?.hidden === true && (pointer == null || stale);
      const hidden = column ? away || (shifted.current && stale) : stale;
      content.style.visibility = hidden ? 'hidden' : '';
      if (!offset) return;
      content.style.setProperty('--ak-tooltip-x', `${offset.x}px`);
      content.style.setProperty('--ak-tooltip-y', `${offset.y}px`);
    };
    place();
    // A pointer move places the box again (and shows a column box hidden by a page shift).
    const unsubscribe = tracker?.subscribe(place);
    const root = placement.layer.parentElement;
    root?.addEventListener('scroll', place, { capture: true, passive: true });
    // Column mode: a page scroll or a window resize moves the plot without a render (a scrolling
    // plot has a fixed width). Under a still pointer the box hides like the pointer rule's;
    // opened by the keyboard it is placed again.
    const onPage = (event: Event) => {
      const own = event.target instanceof Node && root?.contains(event.target);
      if (event.type === 'scroll' && own) return;
      if (tracker?.pointer.current != null) shifted.current = true;
      place();
    };
    if (column) {
      window.addEventListener('scroll', onPage, { capture: true, passive: true });
      window.addEventListener('resize', onPage, { passive: true });
    }
    return () => {
      unsubscribe?.();
      root?.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('scroll', onPage, { capture: true });
      window.removeEventListener('resize', onPage);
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
  if (rowOrder === 'config') {
    // Keys missing from the config keep their place after the configured ones (stable sort).
    const order = Object.keys(config);
    const rank = (key: string) => {
      const index = order.indexOf(key);
      return index < 0 ? order.length : index;
    };
    rows.sort((p, q) => rank(p.key) - rank(q.key));
  }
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
    /** Row order (default 'series'); 'config' lists each metric A then B. */
    rowOrder?: ChartTooltipRowOrder;
    /** By the pointer (default) or pinned to the active date's column (see TooltipPlacement). */
    anchorTo?: ChartTooltipAnchor;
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
  anchorTo = 'pointer',
  ...props
}: ChartTooltipProps) {
  const layer = useChartTooltipLayer();
  const anchor = useRef<SVGGElement>(null);
  const plotTop = usePlotTop();
  const placement: TooltipPlacement | undefined = layer
    ? { layer, anchor, plotTop, mode: anchorTo }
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
   * The pointer tracker of the layer's parent. Default the ChartContainer's; a chart with its own
   * layer passes its own (useChartPointerTracker).
   */
  pointer?: ChartPointerTracker | null;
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
  const tracker = trackedPointer ?? containerPointer;
  const ref = useRef<HTMLDivElement>(null);
  const root = layer.parentElement;
  // Placed after every render and on each pointer move (subscribed while open).
  useLayoutEffect(() => {
    const place = () => {
      const content = ref.current;
      if (!content || !root) return;
      // Hidden while stale (the page scrolled or resized under a still pointer).
      content.style.visibility = tracker?.stale.current ? 'hidden' : '';
      const box = root.getBoundingClientRect();
      const rect = target?.getBoundingClientRect();
      // The pointer; without one (keyboard, touch before a move) the target's top center, then
      // the last pointer position, then the middle of the box, so it never sits at 0,0.
      const anchor = tracker?.pointer.current ??
        (rect ? { x: rect.left - box.left + rect.width / 2, y: rect.top - box.top } : null) ??
        tracker?.last.current ?? { x: box.width / 2, y: box.height / 2 };
      const { x, y } = placeTooltipBox(
        anchor,
        { width: content.offsetWidth, height: content.offsetHeight },
        { width: box.width, height: box.height },
      );
      content.style.setProperty('--ak-tooltip-x', `${x}px`);
      content.style.setProperty('--ak-tooltip-y', `${y}px`);
    };
    place();
    return tracker?.subscribe(place);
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
