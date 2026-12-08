'use client';

import { useEffect, useState } from 'react';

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
  /** Announced to screen readers (a polite status) while the silhouette shows. */
  label?: string;
  /**
   * ms before the silhouette shows (Figma 04.2: a load that ends within 1 second shows no
   * skeleton). Until then the same height stays empty, so nothing flashes or jumps. 0 = at once.
   * Rounded to 100 ms steps up to 2000 (one static CSS class per step).
   */
  delay?: number;
}

/**
 * CSS animation delay per step. The reveal is pure CSS so it also works before hydration: a
 * Suspense fallback streamed from the server is not hydrated while its content is pending, so a
 * script timer never fires there. Literal strings so Tailwind generates them.
 */
const DELAY_CLASS: Record<number, string> = {
  100: 'delay-100',
  200: 'delay-200',
  300: 'delay-300',
  400: 'delay-400',
  500: 'delay-500',
  600: 'delay-600',
  700: 'delay-700',
  800: 'delay-800',
  900: 'delay-900',
  1000: 'delay-1000',
  1100: 'delay-1100',
  1200: 'delay-1200',
  1300: 'delay-1300',
  1400: 'delay-1400',
  1500: 'delay-1500',
  1600: 'delay-1600',
  1700: 'delay-1700',
  1800: 'delay-1800',
  1900: 'delay-1900',
  2000: 'delay-2000',
};

const delayStep = (delay: number) => Math.min(2000, Math.max(0, Math.round(delay / 100) * 100));

/**
 * Hidden (opacity 0, from the first keyframe held over the delay: fill-mode backwards), then
 * shown at once: duration 0, since Figma gives no transition values. With reduced motion it is
 * the same (the delay stays, nothing moves).
 */
const REVEAL = 'animate-in fade-in duration-0 fill-mode-backwards';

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
          vectorEffect="non-scaling-stroke"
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
          vectorEffect="non-scaling-stroke"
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
          vectorEffect="non-scaling-stroke"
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
 * band or dot shapes. No numbers, text or color. Drawn on its own (no chart component) in the
 * Figma variant's coordinates and stretched to the parent's width (Figma proportions; heights
 * and stroke widths stay), so it needs no script and fits in a server render too.
 * No shimmer: Figma names it but gives no values, so it is not drawn. The silhouette is hidden
 * from screen readers; `label` (default "불러오는 중") is read once as a status instead. Put
 * aria-busy on the region that loads. For the first second (`delay`) the place keeps its height
 * but shows nothing (CSS animation delay, so it also holds in a Suspense fallback streamed from
 * the server before hydration).
 */
export function SkeletonChart({
  chart,
  height,
  showHeader = true,
  showBox = true,
  label = '불러오는 중',
  delay = 1000,
}: SkeletonChartProps) {
  const spec = SKELETON_CHART_SPECS[chart];
  const padX = showBox ? 20 : 0;
  const padY = showBox ? spec.padY : 0;
  const step = delayStep(delay);
  const [shown, setShown] = useState(step === 0);

  // State and the status text follow the same delay once hydrated (the silhouette itself is
  // revealed by CSS, so it shows even where this effect never runs).
  useEffect(() => {
    if (step === 0) return undefined;
    const timer = setTimeout(() => setShown(true), step);
    return () => clearTimeout(timer);
  }, [step]);

  // Drawn in Figma coordinates at the Figma width and stretched to the parent's width by the
  // viewBox (preserveAspectRatio none): no measuring, so the server render already fits. Heights
  // are not scaled (the svg is h tall); strokes keep their width (non-scaling-stroke).
  const w = spec.width - padX * 2;
  const h = (height ?? spec.height) - padY * 2;
  const shapes = spec.draw(w, h, spec.hasHeader && showHeader);

  return (
    <div
      data-slot="skeleton-chart"
      data-state={shown ? 'shown' : 'waiting'}
      // Keeps the delay under prefers-reduced-motion (globals.css drops other animation delays).
      data-delayed-reveal={step > 0 || undefined}
      className={cn(
        // flex-1: in a flex column taller than the silhouette (a card place that holds its loaded
        // height) the white box fills it; the silhouette stays at its height, top-aligned.
        'w-full flex-1',
        step > 0 && [REVEAL, DELAY_CLASS[step]],
        showBox && 'rounded-lg bg-ak-bg-skeleton px-ak-20',
        showBox && (spec.padY === 16 ? 'py-ak-16' : 'py-ak-20'),
      )}
    >
      <span role="status" className="sr-only">
        {shown ? label : ''}
      </span>
      <svg
        aria-hidden
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="block overflow-visible"
        focusable="false"
      >
        {shapes.map((shape) => (
          <Shape key={JSON.stringify(shape)} shape={shape} />
        ))}
      </svg>
    </div>
  );
}
