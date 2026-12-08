import type { ComponentProps } from 'react';

import { Marker, type MarkerFill, type MarkerShape } from '@/components/foundation/marker';
import { cn } from '@/lib/utils';

interface LegendItemProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** Figma Label (AK/Body/S, text/secondary), e.g. "수집 위주". */
  label: string;
  /** Figma Marker swap: the series shape. Figma default is bar. */
  shape?: MarkerShape;
  /**
   * Figma Marker Fill. The low-sample legend item uses the chart's own look: line = Circle ·
   * Hollow, stacked bar = Bar · Hatch, table · badge · dot = that Shape · Faded.
   */
  fill?: MarkerFill;
  /**
   * Series color as a static viz text class, e.g. "text-ak-viz-activity-gather".
   * Without it the Marker default (viz/emphasis/value) is used, as in Figma.
   */
  markerClassName?: string;
}

/**
 * Figma Legend Item (291:114): Marker + label, 6 between them. In a legend, items are 16 apart
 * and groups 32 apart, left-aligned under the card header (set that gap on the parent).
 */
export function LegendItem({
  label,
  shape = 'bar',
  fill = 'solid',
  markerClassName,
  className,
  ...props
}: LegendItemProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-ak-6 text-ak-body-s whitespace-nowrap text-ak-text-secondary',
        className,
      )}
      {...props}
    >
      <Marker shape={shape} fill={fill} className={markerClassName} />
      {label}
    </span>
  );
}
