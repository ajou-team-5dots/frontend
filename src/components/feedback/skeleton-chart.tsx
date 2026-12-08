'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import {
  SKELETON_CHART_SPECS,
  type SkeletonChartKind,
  type SkeletonFill,
  type SkeletonShape,
} from './skeleton-chart-layouts';

interface SkeletonChartProps {
  /** Figma Chart: the chart component this loading box stands in for. */
  chart: SkeletonChartKind;
  /**
   * Outer height in px (the Figma instance height). Defaults to the Figma variant height. The
   * plot takes the extra or missing height; text bars keep theirs.
   */
  height?: number;
  /**
   * Figma Show header. Off hides only the title and subtitle bars (the legend stays), for a
   * card that already shows its own title while it loads.
   */
  showHeader?: boolean;
  /**
   * Figma Show box. Off drops the white box and its padding (Figma: padding set to 0), for
   * charts inside one section box.
   */
  showBox?: boolean;
}

const FILL: Record<SkeletonFill, string> = {
  shape: 'fill-ak-bg-skeleton-shape',
  box: 'fill-ak-bg-skeleton',
};

const STROKE: Record<SkeletonFill, string> = {
  shape: 'stroke-ak-bg-skeleton-shape',
  box: 'stroke-ak-bg-skeleton',
};

function Shape({ shape }: { shape: SkeletonShape }) {
  switch (shape.kind) {
    case 'rect':
      return (
        <rect
          x={shape.x}
          y={shape.y}
          width={shape.w}
          height={shape.h}
          rx={shape.r}
          className={FILL[shape.fill]}
        />
      );
    case 'line':
      return (
        <line
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          strokeWidth={shape.width}
          strokeDasharray={shape.dash}
          strokeLinecap="round"
          className={STROKE[shape.stroke]}
        />
      );
    case 'polyline':
      return (
        <polyline
          points={shape.points}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={STROKE.shape}
        />
      );
    case 'path':
      return <path d={shape.d} transform={shape.transform} className={FILL.shape} />;
    default:
      return (
        <circle
          cx={shape.cx}
          cy={shape.cy}
          r={shape.r}
          strokeWidth={shape.width}
          className={cn(
            shape.fill ? FILL[shape.fill] : 'fill-none',
            shape.stroke && STROKE[shape.stroke],
          )}
        />
      );
  }
}

/**
 * Figma Skeleton / Chart (1171:6800): the loading place of one chart. A white box
 * (bg/skeleton, radius/lg 12, padding 20; KPI 카드 16 · 20) with the chart's silhouette in
 * bg/skeleton-shape: title, subtitle and legend bars, axis ticks, grid lines and the line, bar,
 * band or dot shapes. No numbers, text or color. Drawn on its own (no chart component), sized to
 * its place: the width follows the parent, the plot stretches, text bars keep their size.
 * A bright band passes over the silhouettes (shimmer, 1.5s linear, repeat; none with reduced
 * motion); on the white box it does not show. Hidden from screen readers: put aria-busy on the
 * region that loads.
 */
export function SkeletonChart({
  chart,
  height,
  showHeader = true,
  showBox = true,
}: SkeletonChartProps) {
  const spec = SKELETON_CHART_SPECS[chart];
  const padX = showBox ? 20 : 0;
  const padY = showBox ? spec.padY : 0;
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  const gradientId = useId();

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => setMeasured(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Before the first measure (server render) the Figma width is used.
  const w = measured ?? spec.width - padX * 2;
  const h = (height ?? spec.height) - padY * 2;
  const shapes = spec.draw(w, h, spec.hasHeader && showHeader);

  return (
    <div
      ref={ref}
      aria-hidden
      data-slot="skeleton-chart"
      className={cn(
        'w-full',
        showBox && 'rounded-lg bg-ak-bg-skeleton px-ak-20',
        showBox && (spec.padY === 16 ? 'py-ak-16' : 'py-ak-20'),
      )}
    >
      <svg width={w} height={h} className="block overflow-visible" focusable="false">
        {shapes.map((shape) => (
          <Shape key={JSON.stringify(shape)} shape={shape} />
        ))}
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={-w / 2}
            x2={0}
            className="text-ak-bg-skeleton"
          >
            <stop offset={0} stopColor="currentColor" stopOpacity={0} />
            <stop offset={0.5} stopColor="currentColor" stopOpacity={0.6} />
            <stop offset={1} stopColor="currentColor" stopOpacity={0} />
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="0 0"
              to={`${w * 1.5} 0`}
              dur="1.5s"
              repeatCount="indefinite"
            />
          </linearGradient>
        </defs>
        <rect
          data-slot="shimmer"
          width={w}
          height={h}
          fill={`url(#${gradientId})`}
          className="motion-reduce:hidden"
        />
      </svg>
    </div>
  );
}
