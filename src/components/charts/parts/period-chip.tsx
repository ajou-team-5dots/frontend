import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import type { ChartPeriod } from './period-bar';

interface PeriodChipProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** A = the view (조회 기간), B = the compare period (비교 기간). */
  period: ChartPeriod;
}

/**
 * Figma Chart Part / Period Chip (1484:10823): a 16×16 chip that names the period in letters,
 * radius/sm, AK/Label/XS-Strong. A = viz/period/current fill with text/on-action; B = bg/surface
 * with a 1px viz/period/compare-ink border and viz/period/compare-text. Only where A and B split
 * into rows (two-row 100% bars, the table with mini bars).
 */
export function PeriodChip({ period, className, ...props }: PeriodChipProps) {
  return (
    <span
      data-slot="period-chip"
      data-period={period}
      className={cn(
        'inline-flex size-ak-16 shrink-0 items-center justify-center rounded-sm text-ak-label-xs-strong',
        period === 'A'
          ? 'bg-ak-viz-period-current text-ak-text-on-action'
          : 'border border-ak-viz-period-compare-ink bg-ak-bg-surface text-ak-viz-period-compare-text',
        className,
      )}
      {...props}
    >
      {period}
    </span>
  );
}
