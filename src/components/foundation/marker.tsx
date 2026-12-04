import type { SVGProps } from 'react';

import { cn } from '@/lib/utils';
import { RADIUS, STROKE } from '@/styles/tokens';

export const MARKER_SHAPES = [
  'circle',
  'square',
  'diamond',
  'triangle',
  'bar',
  'line',
  'dash',
] as const;

export type MarkerShape = (typeof MARKER_SHAPES)[number];

interface MarkerProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  /** Figma Shape property. Dungeons: forest=circle, rock=square, mine=diamond, nether=triangle. */
  shape?: MarkerShape;
}

// Figma Marker shapes inside the 12×12 frame. Circle, square, bar, line and dash are centered;
// diamond (10×10) and triangle (10×9) sit at the frame's top-left (0, 0), as in Figma.
function Shape({ shape }: { shape: MarkerShape }) {
  switch (shape) {
    case 'square':
      return <rect x={2} y={2} width={8} height={8} fill="currentColor" />;
    case 'diamond':
      return <path d="M5 0L10 5L5 10L0 5Z" fill="currentColor" />;
    case 'triangle':
      return <path d="M5 0L10 9H0Z" fill="currentColor" />;
    case 'bar':
      return <rect x={1} y={1} width={10} height={10} rx={RADIUS.xs} fill="currentColor" />;
    case 'line':
      return <rect x={0} y={4.75} width={12} height={2.5} rx={1.25} fill="currentColor" />;
    case 'dash':
      // Figma draws a 1.5 dashed border (reference line): 3px dashes with 2px gaps, measured
      // from the Figma render.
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
    case 'circle':
    default:
      return <circle cx={6} cy={6} r={4} fill="currentColor" />;
  }
}

/**
 * Figma Marker (12×12): series mark for legends, tables and navigation. Draws in currentColor;
 * the default is viz/emphasis/value (viz/emphasis/reference for dash) as in Figma. Pass a
 * viz text color to recolor it, e.g. className="text-ak-viz-dungeon-forest".
 */
export function Marker({ shape = 'circle', className, ...props }: MarkerProps) {
  return (
    <svg
      width={12}
      height={12}
      viewBox="0 0 12 12"
      aria-hidden
      focusable="false"
      className={cn(
        'shrink-0',
        shape === 'dash' ? 'text-ak-viz-emphasis-reference' : 'text-ak-viz-emphasis-value',
        className,
      )}
      {...props}
    >
      <Shape shape={shape} />
    </svg>
  );
}
