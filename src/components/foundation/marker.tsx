import { useId, type SVGProps } from 'react';

import { cn } from '@/lib/utils';
import { BORDER_WIDTH, RADIUS, STROKE } from '@/styles/tokens';

export const MARKER_SHAPES = [
  'circle',
  'square',
  'diamond',
  'triangle',
  'bar',
  'line',
  'dash',
  'tick',
] as const;

export type MarkerShape = (typeof MARKER_SHAPES)[number];

export const MARKER_FILLS = ['solid', 'hollow', 'hatch', 'faded'] as const;

/**
 * Figma Fill property. Solid is the default; the others are low-sample swatches that match the
 * chart's own low-sample look:
 * - hollow: hollow point (line charts). Circle, square, diamond, triangle.
 * - hatch: hatched swatch (stacked bars). Bar, square.
 * - faded: faded swatch (tables, badges, points). Circle, square, diamond, triangle, bar.
 */
export type MarkerFill = (typeof MARKER_FILLS)[number];

/** Shapes Figma draws for each Fill. Other combinations fall back to solid. */
const FILL_SHAPES: Record<MarkerFill, readonly MarkerShape[]> = {
  solid: MARKER_SHAPES,
  hollow: ['circle', 'square', 'diamond', 'triangle'],
  hatch: ['bar', 'square'],
  faded: ['circle', 'square', 'diamond', 'triangle', 'bar'],
};

interface MarkerProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'fill'> {
  /** Figma Shape property. Dungeons: forest=circle, rock=square, mine=diamond, nether=triangle. */
  shape?: MarkerShape;
  /** Figma Fill property (see MarkerFill). */
  fill?: MarkerFill;
  /**
   * Dash of the Bar · Faded border: 2 2 (Figma Marker), or 3 2 where the swatch stands for the
   * Change Badge Sample=Low border (its dash, so the legend matches the badges it explains).
   */
  dash?: '2 2' | '3 2';
}

// Figma Marker shapes inside the 12×12 frame: circle 8, square 8, diamond 10 at (1, 1), triangle
// 10×9 at (1, 1.5), bar 10 (radius 2), line 12×2.5, dash (reference line), tick 2×12.
function SolidShape({ shape, className }: { shape: MarkerShape; className?: string }) {
  switch (shape) {
    case 'square':
      return <rect x={2} y={2} width={8} height={8} fill="currentColor" className={className} />;
    case 'diamond':
      return <path d="M6 1L11 6L6 11L1 6Z" fill="currentColor" className={className} />;
    case 'triangle':
      return <path d="M6 1.5L11 10.5H1Z" fill="currentColor" className={className} />;
    case 'bar':
      return (
        <rect
          x={1}
          y={1}
          width={10}
          height={10}
          rx={RADIUS.xs}
          fill="currentColor"
          className={className}
        />
      );
    case 'line':
      return <rect x={0} y={4.75} width={12} height={2.5} rx={1.25} fill="currentColor" />;
    case 'dash':
      // Figma draws a 1.5 dashed border (reference line): 3px dashes with 2px gaps.
      return (
        <line
          x1={0}
          y1={6}
          x2={12}
          y2={6}
          stroke="currentColor"
          strokeWidth={STROKE.chartReference}
          strokeDasharray="3 2"
        />
      );
    case 'tick':
      return <rect x={5} y={0} width={2} height={12} fill="currentColor" />;
    case 'circle':
    default:
      return <circle cx={6} cy={6} r={4} fill="currentColor" className={className} />;
  }
}

// Fill=Hollow: a bg/surface hole on the series shape leaves a 1.5px ring (Figma hole nodes).
/**
 * bg/surface hole of Hollow (opaque, a 1.5 ring) and of Faded (60%: a light fill inside a ring of
 * the shape's color; Figma 1015:4382–4388 "hole" opacity 60).
 */
function Hole({ shape, faded = false }: { shape: MarkerShape; faded?: boolean }) {
  const className = cn('fill-ak-bg-surface', faded && 'opacity-60');
  switch (shape) {
    case 'square':
      return <rect x={3.5} y={3.5} width={5} height={5} className={className} />;
    case 'diamond':
      return <path d="M6 3.12L8.88 6L6 8.88L3.12 6Z" className={className} />;
    case 'triangle':
      return <path d="M6 4.59L8.45 9H3.55Z" className={className} />;
    case 'circle':
    default:
      return <circle cx={6} cy={6} r={2.5} className={className} />;
  }
}

// Fill=Hatch: Figma lays a bg/surface 60% veil over the shape with 45° stripe holes. The stripes
// run along x + y = 4k and are 1.41 wide on the x axis, so the veil covers
// 1.41 + 4k < x + y < 4 + 4k inside the shape.
const STRIPE_PITCH = 4;
const STRIPE_WIDTH = 1.41;
const VEIL_PATH = Array.from({ length: 6 }, (_, k) => {
  const from = STRIPE_WIDTH + STRIPE_PITCH * k;
  const to = STRIPE_PITCH * (k + 1);
  return `M${from} 0H${to}L${to - 12} 12H${from - 12}Z`;
}).join('');

function HatchVeil({ shape }: { shape: MarkerShape }) {
  const clipId = `marker-hatch-${useId().replace(/[^\w-]/g, '')}`;
  return (
    <>
      <clipPath id={clipId}>
        <SolidShape shape={shape} />
      </clipPath>
      <path
        d={VEIL_PATH}
        clipPath={`url(#${clipId})`}
        data-part="veil"
        // Figma veil node opacity 60 has no opacity/* token, so Tailwind opacity-60.
        className="fill-ak-bg-surface opacity-60"
      />
    </>
  );
}

/**
 * Figma Marker (12×12): series mark for legends, tables and navigation. Draws in currentColor;
 * the default is viz/period/current, the query period A (viz/emphasis/reference for dash and
 * tick; 12-15 colors, same hex as viz/emphasis/value). Pass a viz text color to recolor it, e.g.
 * className="text-ak-viz-dungeon-forest".
 */
export function Marker({
  shape = 'circle',
  fill = 'solid',
  dash = '2 2',
  className,
  ...props
}: MarkerProps) {
  const variant = FILL_SHAPES[fill].includes(shape) ? fill : 'solid';
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 12 12"
      aria-hidden
      focusable="false"
      data-fill={variant}
      className={cn(
        'shrink-0',
        shape === 'dash' || shape === 'tick'
          ? 'text-ak-viz-emphasis-reference'
          : 'text-ak-viz-period-current',
        className,
      )}
      {...props}
    >
      {/* Faded: the bar swatch is the shape at opacity/low-sample with a dashed border; the
          point swatches keep the shape and lay a 60% bg/surface hole on it (Figma). */}
      <SolidShape
        shape={shape}
        className={
          variant === 'faded' && shape === 'bar' ? 'opacity-(--ak-opacity-low-sample)' : undefined
        }
      />
      {variant === 'hollow' && <Hole shape={shape} />}
      {variant === 'faded' && shape !== 'bar' && <Hole shape={shape} faded />}
      {variant === 'hatch' && <HatchVeil shape={shape} />}
      {variant === 'faded' && shape === 'bar' && (
        // Figma: 1px inside dashed border in viz/low-sample (2 on, 2 off), so the path sits 0.5 in.
        <rect
          x={1.5}
          y={1.5}
          width={9}
          height={9}
          rx={RADIUS.xs - BORDER_WIDTH.thin / 2}
          fill="none"
          strokeWidth={BORDER_WIDTH.thin}
          strokeDasharray={dash}
          data-part="border"
          className="stroke-ak-viz-low-sample"
        />
      )}
    </svg>
  );
}
