'use client';

import { createContext, use, useId, useLayoutEffect, useRef, type RefObject } from 'react';

import { cn } from '@/lib/utils';

import { CHART_GEOMETRY } from './chart-config';

/** Receives each y tick label's width (undefined when the label goes away), by tick id. */
type TickWidthReporter = (id: string, width: number | undefined) => void;

/** Set by ChartYAxis around its axis; x axis ticks have no reporter. */
export const TickWidthContext = createContext<TickWidthReporter | null>(null);

/**
 * Reports a y tick label's width to its ChartYAxis, which widens the label column when a label
 * does not fit. Measures again when the text changes and when web fonts finish loading. Custom
 * y ticks call it with their own <text> ref.
 */
export function useReportTickWidth(ref: RefObject<SVGTextElement | null>, text: string) {
  const report = use(TickWidthContext);
  const id = useId();
  useLayoutEffect(() => {
    const label = ref.current;
    if (!report || !label) return undefined;
    const measure = () => report(id, label.getBBox().width);
    measure();
    document.fonts.addEventListener('loadingdone', measure);
    return () => {
      document.fonts.removeEventListener('loadingdone', measure);
      report(id, undefined);
    };
  }, [report, id, ref, text]);
}

interface ChartAxisTickProps {
  /** y axis: right-aligned and centered on the grid line. x axis: centered below the axis. */
  axis: 'x' | 'y';
  /** Label color class (fill-*). Default fill-ak-viz-axis-label (Figma viz/axis/label). */
  labelClassName?: string;
  /**
   * Label text style: AK/Caption (default) or AK/Body/S (03.8 단계별 점 선 그래프 1451:11967, the
   * y labels 14/20).
   */
  labelText?: 'caption' | 'body-s';
  // The props below are filled in by recharts when it clones the tick element.
  x?: number | string;
  y?: number | string;
  index?: number;
  payload?: { value?: unknown };
  tickFormatter?: (value: unknown, index: number) => string;
}

/**
 * Axis tick label: AK/Caption in viz/axis/label, proportional figures (Figma 327:1177, 327:1182).
 * Pass as an element, `tick={<ChartAxisTick axis="y" />}`; the axis tickFormatter still applies.
 */
export function ChartAxisTick({
  axis,
  labelClassName = 'fill-ak-viz-axis-label',
  labelText = 'caption',
  x,
  y,
  index = 0,
  payload,
  tickFormatter,
}: ChartAxisTickProps) {
  const ref = useRef<SVGTextElement>(null);
  const value = payload?.value;
  const text = tickFormatter ? tickFormatter(value, index) : String(value);
  useReportTickWidth(ref, text);
  if (x == null || y == null) return null;
  // y labels: the 18 line box is centered on the grid line. x labels: the line box top sits at
  // y, so its middle is half a line lower. Both center the text (see captionHalfLine).
  const centerY = axis === 'y' ? Number(y) : Number(y) + CHART_GEOMETRY.captionHalfLine;
  return (
    <text
      ref={ref}
      x={x}
      y={centerY}
      textAnchor={axis === 'y' ? 'end' : 'middle'}
      dominantBaseline="central"
      className={cn(labelText === 'body-s' ? 'text-ak-body-s' : 'text-ak-caption', labelClassName)}
    >
      {text}
    </text>
  );
}
