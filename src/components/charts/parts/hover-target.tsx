'use client';

import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/lib/utils';
import { BORDER_WIDTH, COLOR, SPACE } from '@/styles/tokens';

import { useChartTooltipLayer } from './chart-container';

interface ChartValueTooltipContentProps {
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Figma Tooltip Type=Value (292:287): one value in a white box. bg/surface, 1px border/subtle,
 * radius/md, Elevation/1, 6/12 padding, AK/Label/M-Strong text/primary. The chart's own copy of
 * the box, so it can render into the ChartContainer tooltip layer.
 */
export function ChartValueTooltipContent({
  children,
  className,
  ref,
}: ChartValueTooltipContentProps) {
  return (
    <div
      ref={ref}
      role="presentation"
      className={cn(
        'flex w-fit items-center justify-center rounded-md border border-ak-border-subtle bg-ak-bg-surface px-ak-12 py-ak-6 text-ak-label-m-strong whitespace-nowrap text-ak-text-primary shadow-ak-elevation-1',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Tooltip 8 above the hovered segment (Figma 1043:13867: anchor −42, 34 tall). */
const TOOLTIP_GAP = SPACE['8'];

interface SegmentTooltipProps {
  layer: HTMLElement;
  target: SVGRectElement;
  text: ReactNode;
}

/** The Value tooltip in the container's tooltip layer, centered 8 above the target box. */
function SegmentTooltip({ layer, target, text }: SegmentTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const content = ref.current;
    if (!content) return;
    const box = layer.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const x = rect.left - box.left + rect.width / 2 - content.offsetWidth / 2;
    const y = rect.top - box.top - TOOLTIP_GAP - content.offsetHeight;
    content.style.setProperty('--ak-tooltip-x', `${x}px`);
    content.style.setProperty('--ak-tooltip-y', `${y}px`);
  });
  return createPortal(
    <ChartValueTooltipContent
      ref={ref}
      className="translate-x-(--ak-tooltip-x) translate-y-(--ak-tooltip-y)"
    >
      {text}
    </ChartValueTooltipContent>,
    layer,
  );
}

interface ChartSegmentHoverTargetProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Tooltip text, e.g. "수집 위주 21%". */
  value: ReactNode;
}

/**
 * Figma Chart Part / Hover Target, Kind=Segment (1043:13810, Hover 1043:13865): a transparent
 * box over one bar segment. On hover: a 2px text/primary outline inside the segment and a Value
 * tooltip centered 8 above it (in the ChartContainer tooltip layer, so nothing clips it).
 * Pointer only: the value is also in the chart's screen-reader text.
 */
export function ChartSegmentHoverTarget({
  x,
  y,
  width,
  height,
  value,
}: ChartSegmentHoverTargetProps) {
  const layer = useChartTooltipLayer();
  const [target, setTarget] = useState<SVGRectElement | null>(null);
  const [hovered, setHovered] = useState(false);
  if (width <= 0 || height <= 0) return null;
  const inset = BORDER_WIDTH.thick / 2;
  return (
    <g data-slot="hover-target" data-kind="segment" data-state={hovered ? 'hover' : 'default'}>
      <rect
        ref={setTarget}
        x={x}
        y={y}
        width={width}
        height={height}
        fill="transparent"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      />
      {hovered && (
        <rect
          data-slot="hover-outline"
          x={x + inset}
          y={y + inset}
          width={Math.max(0, width - BORDER_WIDTH.thick)}
          height={Math.max(0, height - BORDER_WIDTH.thick)}
          fill="none"
          stroke={COLOR.text.primary}
          strokeWidth={BORDER_WIDTH.thick}
          pointerEvents="none"
        />
      )}
      {hovered && layer && target && <SegmentTooltip layer={layer} target={target} text={value} />}
    </g>
  );
}
