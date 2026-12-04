import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { Card } from './card';

/** Figma Delta. Up = harder (red), Down = easier (teal), as Figma binds color to direction. */
export type KpiDelta = 'none' | 'up' | 'down';

interface KpiCardProps {
  /** Figma Label, e.g. "교전 수". */
  label: string;
  /** Figma Value, already formatted, e.g. "14,065회". */
  value: string;
  /** Figma Caption: denominator and scope, e.g. "모든 장소 · 36일 전체". */
  caption: string;
  delta?: KpiDelta;
  /** Change shown next to the value when delta is up or down, e.g. "12%". */
  deltaValue?: string;
  className?: string;
}

/**
 * Figma KPI Card (292:263): headline metric at the top of a detail page. Label → value
 * (AK/Numeric/KPI, tabular numbers) → caption. A change is an arrow + percentage colored by
 * burden: up = harder (text/danger, icon viz/diverging/harder-ink), down = easier
 * (viz/diverging/easier-ink). Colors follow Figma as decided on 12/05. 3-column width.
 */
export function KpiCard({
  label,
  value,
  caption,
  delta = 'none',
  deltaValue,
  className,
}: KpiCardProps) {
  const showDelta = delta !== 'none' && deltaValue;
  return (
    <Card className={cn('gap-ak-4 py-ak-16', className)}>
      <p className="text-ak-label-m whitespace-nowrap text-ak-text-secondary">{label}</p>
      <div className="flex items-baseline gap-ak-8">
        <p className="text-ak-numeric-kpi whitespace-nowrap text-ak-text-primary tabular-nums">
          {value}
        </p>
        {showDelta ? (
          <p className="flex items-center gap-ak-2 text-ak-label-s-strong whitespace-nowrap tabular-nums">
            <Icon
              name={delta === 'up' ? 'arrow-up' : 'arrow-down'}
              label={delta === 'up' ? '증가' : '감소'}
              className={
                delta === 'up'
                  ? 'text-ak-viz-diverging-harder-ink'
                  : 'text-ak-viz-diverging-easier-ink'
              }
            />
            <span
              className={
                delta === 'up' ? 'text-ak-text-danger' : 'text-ak-viz-diverging-easier-ink'
              }
            >
              {deltaValue}
            </span>
            {/* Same wording as ChangeBadge: Figma ties up to harder (red), down to easier (teal). */}
            <span className="sr-only">{delta === 'up' ? ', 어려워짐' : ', 쉬워짐'}</span>
          </p>
        ) : null}
      </div>
      <p className="text-ak-caption whitespace-nowrap text-ak-text-secondary">{caption}</p>
    </Card>
  );
}
