import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * The swatch (12, radius 2) of each period, shared by the Period Legend and the Period Pair
 * Picker. A = viz/period/current; B = viz/period/compare-fill with a 1px compare-ink border.
 * TODO(F1): viz/period/* are not tokens yet: action/primary (#03797a in Figma, the same value),
 * viz/track and viz/annotation/patch stand in.
 */
export const PERIOD_SWATCH = {
  view: 'bg-ak-action-primary',
  compare: 'border-(length:--ak-border-width-thin) border-ak-viz-annotation-patch bg-ak-viz-track',
} as const;

/** A run of days, both ends included, as the pages read it from the URL (period.ts). */
export interface LegendPeriod {
  /** YYYY-MM-DD */
  from: string;
  to: string;
  days: number;
}

const monthDay = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

/** "11.23 – 11.29 · 7일" (one day: "11.23 · 1일"), as the pickers write a range. */
export const periodText = ({ from, to, days }: LegendPeriod) =>
  `${from === to ? monthDay(from) : `${monthDay(from)} – ${monthDay(to)}`} · ${days}일`;

interface PeriodLegendItemProps {
  name: string;
  swatch: string;
  text: string;
}

function PeriodLegendItem({ name, swatch, text }: PeriodLegendItemProps) {
  return (
    <span className="inline-flex items-center gap-ak-6 whitespace-nowrap">
      <span aria-hidden className={cn('size-ak-12 shrink-0 rounded-xs', swatch)} />
      <span className="text-ak-label-s-strong text-ak-text-primary">{name}</span>
      <span className="text-ak-body-s text-ak-text-secondary">{text}</span>
    </span>
  );
}

interface PeriodLegendProps extends Omit<ComponentProps<'p'>, 'children'> {
  /** The view period (조회 A). */
  view: LegendPeriod;
  /** The compare period (비교 B); null = no whole compare period before the view. */
  compare: LegendPeriod | null;
}

/**
 * Figma Period Legend Type=막대 (1431:8227): the two periods' names and dates, once, at the right
 * end of the detail pages' Page Header (not repeated in section or chart heads). Each item: swatch
 * 12, 6, the name (AK/Label/S-Strong text/primary: 조회 A · 비교 B), 6, the range (AK/Body/S
 * text/secondary); items 20 apart. Without a compare period B reads "없음" (no Figma variant).
 */
export function PeriodLegend({ view, compare, className, ...props }: PeriodLegendProps) {
  return (
    <p
      data-slot="period-legend"
      className={cn('flex items-center gap-ak-20', className)}
      {...props}
    >
      <PeriodLegendItem name="조회 A" swatch={PERIOD_SWATCH.view} text={periodText(view)} />
      <PeriodLegendItem
        name="비교 B"
        swatch={PERIOD_SWATCH.compare}
        text={compare ? periodText(compare) : '없음'}
      />
    </p>
  );
}
