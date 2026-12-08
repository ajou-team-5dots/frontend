import { Marker } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';

import { vizTextClass } from './chart-config';

/**
 * Figma Marker Fill for a low-sample swatch, matching the chart's mark: 'hollow' (line charts,
 * Circle · Hollow) or 'hatch' (stacked bars, Bar · Hatch = Chart Part / Hatch Style=Subtle).
 */
export type LowSampleSwatch = 'hollow' | 'hatch';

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
 * 12, 6 gap, AK/Body/S text/secondary), with the foundation Marker's Fill.
 */
export function ChartLowSampleLegendItem({
  label,
  swatch,
  color,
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
      <Marker
        shape={swatch === 'hollow' ? 'circle' : 'bar'}
        fill={swatch}
        className={(color && vizTextClass(color)) ?? 'text-ak-viz-axis-label'}
      />
      {label}
    </span>
  );
}
