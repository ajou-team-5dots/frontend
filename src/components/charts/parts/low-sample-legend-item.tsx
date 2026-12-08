import { cn } from '@/lib/utils';
import { COLOR, DATAVIZ, RADIUS, STROKE } from '@/styles/tokens';

import { ChartHatch } from './hatch';

/**
 * Figma Marker Fill for a low-sample swatch, matching the chart's mark: 'hollow' (line charts,
 * hollow points) or 'hatch' (stacked bars, Chart Part / Hatch Style=Subtle).
 */
export type LowSampleSwatch = 'hollow' | 'hatch';

/** Marker frame 12 (Figma 291:113): circle 8 (hole 5, so a 1.5 ring), bar 10 at 1 with radius/xs. */
const FRAME = 12;
const BAR_INSET = 1;
const BAR_SIZE = 10;

interface ChartLowSampleLegendItemProps {
  /** "표본 부족(기준)", e.g. "표본 부족(분류한 런 30 미만)". */
  label: string;
  swatch: LowSampleSwatch;
  /** Swatch color, a DATAVIZ var. Default viz/axis/label (Figma 1073:16918). */
  color?: string;
  className?: string;
}

/**
 * Figma Legend Item with a low-sample Marker (Fill=Hollow or Hatch): goes last in a chart
 * legend, 16 after the item before it (Legend Item 291:114 rule). Same box as LegendItem (Marker
 * 12, 6 gap, AK/Body/S text/secondary); the swatch is drawn here until the foundation Marker
 * has the Fill property.
 */
export function ChartLowSampleLegendItem({
  label,
  swatch,
  color = DATAVIZ.axis.label,
  className,
}: ChartLowSampleLegendItemProps) {
  return (
    <span
      data-slot="low-sample-legend-item"
      className={cn(
        'inline-flex items-center gap-ak-6 text-ak-body-s whitespace-nowrap text-ak-text-secondary',
        className,
      )}
    >
      <svg
        width={FRAME}
        height={FRAME}
        viewBox={`0 0 ${FRAME} ${FRAME}`}
        aria-hidden
        focusable="false"
        className="shrink-0"
      >
        {swatch === 'hollow' ? (
          <circle
            cx={FRAME / 2}
            cy={FRAME / 2}
            r={4 - STROKE.icon / 2}
            fill={COLOR.bg.surface}
            stroke={color}
            strokeWidth={STROKE.icon}
          />
        ) : (
          <>
            <rect
              x={BAR_INSET}
              y={BAR_INSET}
              width={BAR_SIZE}
              height={BAR_SIZE}
              rx={RADIUS.xs}
              fill={color}
            />
            <ChartHatch
              x={BAR_INSET}
              y={BAR_INSET}
              width={BAR_SIZE}
              height={BAR_SIZE}
              radius={RADIUS.xs}
            />
          </>
        )}
      </svg>
      {label}
    </span>
  );
}
