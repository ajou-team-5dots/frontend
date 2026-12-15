'use client';

import { useCallback, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { CartesianGrid, DefaultZIndexes, ReferenceLine, YAxis, type YAxisProps } from 'recharts';

import { BORDER_WIDTH, DATAVIZ } from '@/styles/tokens';

import { ChartAxisTick, TickWidthContext } from './chart-axis-tick';
import { CHART_GEOMETRY, formatCount } from './chart-config';
import { useChartYLabelColumn } from './chart-container';

interface PixelLineProps {
  /** Which line, for tests and Design Mode. */
  part: 'grid' | 'baseline';
  // Filled in by recharts when it clones the line element.
  x1?: number | string;
  y1?: number | string;
  x2?: number | string;
  y2?: number | string;
  stroke?: string;
  strokeWidth?: number | string;
}

/**
 * Horizontal axis line drawn like Figma's 1px rectangles: the stroke box starts at the tick y
 * (y 4 → covers 4–5) instead of straddling it (3.5–4.5), so it lands on whole pixels.
 */
function PixelLine({
  part,
  x1,
  y1,
  x2,
  y2,
  stroke,
  strokeWidth = BORDER_WIDTH.thin,
}: PixelLineProps) {
  if (x1 == null || y1 == null || x2 == null || y2 == null) return null;
  const shift = Number(strokeWidth) / 2;
  return (
    <line
      data-chart-line={part}
      x1={x1}
      y1={Number(y1) + shift}
      x2={x2}
      y2={Number(y2) + shift}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

/**
 * Figma Y Axis Ticks property (3 | 5): 5 is the document default (4–6 ticks), 3 is for small
 * multiples. tickCount also takes any other count, and `ticks` takes exact values.
 */
export type ChartYAxisTicks = 3 | 5;

interface ChartYAxisProps extends Omit<
  YAxisProps,
  'tick' | 'tickCount' | 'ticks' | 'domain' | 'tickFormatter' | 'ref'
> {
  /** Figma Ticks (3 | 5, default 5) or any other count. Ignored when `ticks` is given. */
  tickCount?: ChartYAxisTicks | number;
  /** Exact tick values, e.g. [0, 4000, 8000]. Without max, the axis tops out at the last one. */
  ticks?: readonly number[];
  /**
   * Tick label element; recharts clones it with each tick's position and value. Default
   * <ChartAxisTick axis="y" /> (AK/Caption, right-aligned).
   */
  tick?: ReactElement;
  /** Label color class for the default tick (fill-*). Default fill-ak-viz-axis-label. */
  labelClassName?: string;
  /**
   * Top of the value axis. The axis always starts at 0 (no log scale, no cropped baseline).
   * Pick a round value that divides evenly by tickCount − 1 (5 ticks: 2,000 → 500 steps; 3
   * ticks: 100 → 50 steps), or recharts rounds the steps and the top tick moves past max.
   * Data (or a reference line) above max stretches the axis to fit. Omit it to let recharts
   * pick a round top from the data.
   */
  max?: number;
  /** Tick label text, default thousands separators (1,500). */
  formatValue?: (value: number) => string;
  /** Horizontal grid lines at each tick (viz/axis/grid). Turn off for a second (right) axis. */
  grid?: boolean;
  /**
   * Narrowest label column (default CHART_GEOMETRY.yAxisWidth 48). The 03.8 날짜별 선 · 단계별 점
   * 선 그래프 use 44 (labels end at 38, the plot 6 after them).
   */
  minWidth?: number;
  /** Labels to plot (default CHART_GEOMETRY.tickGap 8; 6 in the 03.8 line charts). */
  labelGap?: number;
}

/**
 * Figma Chart Part / Y Axis (327:1177): value axis + horizontal grid. Put it inside a recharts
 * cartesian chart with CHART_GEOMETRY.margin (plot inset 4 top and bottom, grid to the right
 * edge, as the component). Labels right-aligned 8 left of the plot in a 48 column, grid lines
 * 1px viz/axis/grid, and the 0 baseline 1px viz/axis/baseline (darker than the grid).
 *
 * A label longer than the column's 40 (e.g. "20,000") widens the column to the longest label
 * + 8, as the Figma document rule says ("y레이블 영역 48, 레이블 길이에 맞춰 늘림"); the plot
 * narrows by the difference. The left column's width goes to the ChartContainer, so the HTML
 * x label row and ChartScroll follow it. Labels never run past the chart's left edge, where a scrolling
 * plot would clip them.
 */
export function ChartYAxis({
  tickCount = 5,
  ticks,
  tick,
  labelClassName,
  max,
  formatValue = formatCount,
  grid = true,
  minWidth = CHART_GEOMETRY.yAxisWidth,
  labelGap = CHART_GEOMETRY.tickGap,
  yAxisId,
  orientation,
  ...props
}: ChartYAxisProps) {
  // Label widths live in a ref; only the column width is state, so measuring labels re-renders
  // the axis only when the column really changes. Every re-render hands recharts new axis
  // settings (domain, formatter), which redraws the bars and replaces their label nodes.
  const labelWidths = useRef(new Map<string, number>());
  const [width, setWidth] = useState<number>(minWidth);
  const reportLabelWidth = useCallback(
    (id: string, labelWidth: number | undefined) => {
      if (labelWidth == null) labelWidths.current.delete(id);
      else labelWidths.current.set(id, labelWidth);
      const longest = Math.max(0, ...labelWidths.current.values());
      setWidth(Math.max(minWidth, Math.ceil(longest) + labelGap));
    },
    [minWidth, labelGap],
  );
  // The left column's width goes up to the ChartContainer, for the x label row and ChartScroll.
  const { setWidth: setColumnWidth } = useChartYLabelColumn();
  const isLeft = orientation !== 'right';
  useLayoutEffect(() => {
    if (isLeft) setColumnWidth(width);
  }, [isLeft, setColumnWidth, width]);
  return (
    <>
      {grid && (
        <CartesianGrid
          vertical={false}
          stroke={DATAVIZ.axis.grid}
          strokeWidth={BORDER_WIDTH.thin}
          horizontal={<PixelLine part="grid" />}
          yAxisId={yAxisId}
        />
      )}
      <TickWidthContext value={reportLabelWidth}>
        <YAxis
          yAxisId={yAxisId}
          orientation={orientation}
          width={width}
          tickCount={tickCount}
          ticks={ticks}
          interval={0}
          domain={[0, max ?? ticks?.at(-1) ?? 'auto']}
          axisLine={false}
          tickLine={false}
          tickSize={0}
          tickMargin={labelGap}
          tick={tick ?? <ChartAxisTick axis="y" labelClassName={labelClassName} />}
          tickFormatter={(value: unknown) =>
            typeof value === 'number' ? formatValue(value) : String(value)
          }
          {...props}
        />
      </TickWidthContext>
      {grid && (
        // Figma 326:1049: the baseline sits under bars, lines and points (just above the grid),
        // so a line or point at 0 stays visible on it.
        <ReferenceLine
          y={0}
          yAxisId={yAxisId}
          zIndex={DefaultZIndexes.grid + 1}
          stroke={DATAVIZ.axis.baseline}
          strokeWidth={BORDER_WIDTH.thin}
          shape={<PixelLine part="baseline" />}
        />
      )}
    </>
  );
}
