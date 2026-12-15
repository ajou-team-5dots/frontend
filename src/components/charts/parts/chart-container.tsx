'use client';

import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useState,
  type ComponentProps,
  type RefObject,
} from 'react';

import { cn } from '@/lib/utils';

import { CHART_GEOMETRY, type ChartConfig } from './chart-config';
import { useChartPointer, type TooltipPoint } from './tooltip-position';

const ChartConfigContext = createContext<ChartConfig>({});

/** The series config of the nearest ChartContainer (labels, colors, markers by data key). */
export function useChartConfig(): ChartConfig {
  return use(ChartConfigContext);
}

const ChartTooltipLayerContext = createContext<HTMLElement | null>(null);

/**
 * The nearest ChartContainer's tooltip layer: a box over the whole container that ChartTooltip
 * renders into, outside any scrolling plot. null outside a ChartContainer (or before mount).
 */
export function useChartTooltipLayer(): HTMLElement | null {
  return use(ChartTooltipLayerContext);
}

/**
 * A tooltip layer shared by several ChartContainers (ChartTooltipBounds): their tooltips render
 * there and stay inside its box instead of their own. null: each container uses its own layer.
 */
const SharedTooltipLayerContext = createContext<HTMLElement | null>(null);

/**
 * Widens the tooltip bounds of the charts inside it to this box (e.g. the small multiples of one
 * card): a panel's tooltip may run over the next panel and flips only at this box's edges. The
 * shared layer is above the panels (z-10), so the next panel's svg never covers the tooltip.
 */
export function ChartTooltipBounds({ className, children, ...props }: ComponentProps<'div'>) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  return (
    <SharedTooltipLayerContext value={layer}>
      <div className={cn('relative', className)} {...props}>
        {children}
        <div
          ref={setLayer}
          data-slot="chart-tooltip-layer"
          className="pointer-events-none absolute inset-0 z-10 *:absolute *:top-0 *:left-0"
        />
      </div>
    </SharedTooltipLayerContext>
  );
}

const ChartPointerContext = createContext<RefObject<TooltipPoint | null> | null>(null);

/**
 * The pointer over the nearest ChartContainer (its pixels, null when it is not over it or the
 * last input was the keyboard), tracked from the container's mount, so a tooltip that opens on
 * hover knows where the pointer already is.
 */
export function useChartContainerPointer(): RefObject<TooltipPoint | null> | null {
  return use(ChartPointerContext);
}

/** The left y label column of the chart: its width and how ChartYAxis reports a new one. */
interface ChartYLabelColumn {
  width: number;
  setWidth: (width: number) => void;
}

const ChartYLabelColumnContext = createContext<ChartYLabelColumn>({
  width: CHART_GEOMETRY.yAxisWidth,
  setWidth: () => {},
});

/**
 * Width of the nearest ChartContainer's left y label column: 48 (Figma), or wider when ChartYAxis
 * widened it for long labels. ChartScroll sizes the plot with it; HTML rows under the plot inset
 * by it with `pl-(--ak-chart-y-label-width,var(--ak-space-48))`, the CSS variable the container
 * sets to the same value.
 */
export function useChartYLabelColumn(): ChartYLabelColumn {
  return use(ChartYLabelColumnContext);
}

interface ChartContainerProps extends Omit<ComponentProps<'div'>, 'role' | 'aria-label'> {
  /** Series by data key. Tooltip and legend read labels, colors and markers from it. */
  config: ChartConfig;
  /**
   * Accessible name of the chart (role="figure"), e.g. the card's chart title "일별 전체 교전".
   * recharts makes the svg focusable (arrow keys move the tooltip), so it needs a name.
   */
  label: string;
}

/**
 * Wraps one recharts chart (put `responsive width="100%" height={...}` on it). Sets the chart
 * text defaults (Pretendard AK/Caption; proportional figures, as Figma draws chart numbers) and
 * shares the series config with the parts below it. The svg does not clip, so the top and
 * bottom axis labels may overflow the plot inset as in Figma. A named figure; when the svg has keyboard
 * focus the wrapper shows the focus ring (the svg's own outline is hidden). Charts are client
 * components because recharts measures the DOM.
 *
 * Tooltips render into a layer over the whole container (legend and titles included), so a
 * plot that scrolls sideways (overflow, which also clips vertically) does not cut them off.
 * It also keeps the left y label column width (see useChartYLabelColumn) as context and as the
 * --ak-chart-y-label-width CSS variable on its root.
 */
export function ChartContainer({
  config,
  label,
  className,
  children,
  ...props
}: ChartContainerProps) {
  const [ownLayer, setTooltipLayer] = useState<HTMLElement | null>(null);
  // Inside ChartTooltipBounds the tooltips use the shared layer (and its box) instead.
  const sharedLayer = use(SharedTooltipLayerContext);
  const tooltipLayer = sharedLayer ?? ownLayer;
  const pointer = useChartPointer(tooltipLayer?.parentElement ?? null);
  const [yLabelWidth, setYLabelWidth] = useState<number>(CHART_GEOMETRY.yAxisWidth);
  const yLabelColumn = useMemo(
    () => ({ width: yLabelWidth, setWidth: setYLabelWidth }),
    [yLabelWidth],
  );
  // The layer's parent is the root div (no ref on the root, so a caller's ref still works).
  useLayoutEffect(() => {
    ownLayer?.parentElement?.style.setProperty('--ak-chart-y-label-width', `${yLabelWidth}px`);
  }, [ownLayer, yLabelWidth]);
  return (
    <ChartConfigContext value={config}>
      <ChartYLabelColumnContext value={yLabelColumn}>
        <ChartTooltipLayerContext value={tooltipLayer}>
          <ChartPointerContext value={pointer}>
            <div
              data-slot="chart"
              role="figure"
              aria-label={label}
              className={cn(
                'relative w-full rounded-md font-sans text-ak-caption text-ak-text-primary **:outline-hidden has-focus-visible:shadow-ak-focus-ring [&_svg]:overflow-visible',
                className,
              )}
              {...props}
            >
              {children}
              {/* recharts' tooltip wrapper (the layer's child) sits at its top left; the tooltip
                content moves itself from there with translate classes. */}
              <div
                ref={setTooltipLayer}
                data-slot="chart-tooltip-layer"
                className="pointer-events-none absolute inset-0 *:absolute *:top-0 *:left-0"
              />
            </div>
          </ChartPointerContext>
        </ChartTooltipLayerContext>
      </ChartYLabelColumnContext>
    </ChartConfigContext>
  );
}
