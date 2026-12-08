import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { Card } from './card';

/** Figma Delta. Up = grew (viz/diverging/increase-ink), Down = shrank (decrease-ink). */
export type KpiDelta = 'none' | 'up' | 'down';

interface KpiCardProps {
  /** Figma Label, e.g. "교전 수". */
  label: string;
  /** Figma Value, already formatted, e.g. "180.3". */
  value: string;
  /** Figma Unit after the value, e.g. "회/일" (daily average), "%". */
  unit?: string;
  /**
   * Figma Caption: denominator, period or total, e.g. "11.23 – 11.29 · 7일 · 합 1,262회",
   * "사망 0회 / 교전 1,262회".
   */
  caption: string;
  /**
   * Figma Show scope + Scope: the scope before the caption, e.g. "모든 장소 · 전체 단계". Shown as
   * "Scope · Caption" with equal space around the dot. Leave it out when the caption has no scope.
   */
  scope?: string;
  delta?: KpiDelta;
  /** Change in the metric's own unit (%p for rates), e.g. "12.4회/일", "0.3%p". */
  deltaValue?: string;
  className?: string;
}

// Ink by direction, not by burden (Figma 12/08). TODO(tokens): harder/easier → increase/decrease
// once the token rename is on dev.
const DELTA_INK = {
  up: 'text-ak-viz-diverging-harder-ink',
  down: 'text-ak-viz-diverging-easier-ink',
} as const;

/**
 * Figma KPI Card (292:263): headline metric at the top of a detail page. Label (AK/Label/M) →
 * value (AK/Numeric/KPI) + unit (AK/Label/M, 4 after, baseline) + delta → caption (AK/Caption).
 * Delta = arrow 16 + value (AK/Label/S-Strong), gap 2, 4 after the unit, in the direction ink.
 * 3-column width, padding 16/20, gap 4.
 */
export function KpiCard({
  label,
  value,
  unit,
  caption,
  scope,
  delta = 'none',
  deltaValue,
  className,
}: KpiCardProps) {
  const showDelta = delta !== 'none' && deltaValue;
  return (
    <Card className={cn('gap-ak-4 py-ak-16', className)}>
      <p className="text-ak-label-m whitespace-nowrap text-ak-text-secondary">{label}</p>
      <div className="flex items-baseline gap-ak-4 whitespace-nowrap">
        <p className="text-ak-numeric-kpi text-ak-text-primary">{value}</p>
        {unit ? <p className="text-ak-label-m text-ak-text-secondary">{unit}</p> : null}
        {showDelta ? (
          <p
            className={cn(
              // Baseline from the text, as Figma's baseline row; the arrow is centered on it.
              'flex items-baseline gap-ak-2 pl-ak-4 text-ak-label-s-strong',
              DELTA_INK[delta],
            )}
          >
            <Icon
              name={delta === 'up' ? 'arrow-up' : 'arrow-down'}
              label={delta === 'up' ? '증가' : '감소'}
              className="self-center"
            />
            {deltaValue}
          </p>
        ) : null}
      </div>
      <p className="text-ak-caption whitespace-nowrap text-ak-text-secondary">
        {scope ? `${scope} · ${caption}` : caption}
      </p>
    </Card>
  );
}
