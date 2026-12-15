import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * Where the day sits in the selected range (Figma Type In-range|Range-start|Range-end|Single), or
 * in the compare period of the Period Pair Picker (Figma Type Compare-start|Compare-in|
 * Compare-end; compare-single = a one-day compare period, the ringed dot without a band).
 */
export type CalendarDaySelection =
  | 'none'
  | 'in-range'
  | 'range-start'
  | 'range-end'
  | 'single'
  | 'compare-start'
  | 'compare-in'
  | 'compare-end'
  | 'compare-single';

// Figma Calendar Day (392:1840). Cell 40×36 (size/control/lg × size/control/md). Dot 32×32 at
// (4, 2); band 32 high at top 2. AK/Label/S, and AK/Label/S-Strong in text/on-action inside the
// filled dot. Today = 1.5 (stroke/icon) border/selected ring. Outside = text/tertiary, Disabled =
// text/disabled (Figma split them). Blocked (964:7648) = bg/surface-muted band, text/tertiary and
// an 18×1 text/tertiary strike at (11, 18). Keyboard focus (no Figma variant) puts AK/Focus/Ring
// on the dot. Compare-start/in/end (1432:9123, 1432:9127, 1432:9130) = the same band and dot
// places in viz/period/compare-fill, the ends a bg/surface dot with a 1.5 (stroke/icon)
// viz/period/compare-ink ring and AK/Label/S-Strong text/primary, the days between AK/Label/S.
// In the Period Pair Picker the view's band is viz/seq/teal-1 (tone="period", Figma 1432:9181).
const BAND_CLASS: Partial<Record<CalendarDaySelection, string>> = {
  'in-range': 'inset-x-0',
  'range-start': 'right-0 left-1/2',
  'range-end': 'right-1/2 left-0',
  'compare-in': 'inset-x-0',
  'compare-start': 'right-0 left-1/2',
  'compare-end': 'right-1/2 left-0',
};

const COMPARE: ReadonlySet<CalendarDaySelection> = new Set([
  'compare-start',
  'compare-in',
  'compare-end',
  'compare-single',
]);

interface CalendarDayProps extends Omit<ComponentProps<'button'>, 'children' | 'type'> {
  /** Figma Day. Day of the month. */
  day: number;
  selection?: CalendarDaySelection;
  /** Figma Type=Today. */
  today?: boolean;
  /**
   * Figma Type=Outside: a day of the previous or next month that has data. Not selectable (pass
   * disabled too) and no hover. An outside day without data is plain Disabled.
   */
  outside?: boolean;
  /**
   * Figma Type=Blocked: a day that belongs to the other period (the viewed period while picking
   * the comparison period; the two cannot overlap). Not selectable (pass disabled too).
   */
  blocked?: boolean;
  /** Full date read by screen readers instead of the bare number (e.g. "2026년 11월 10일"). */
  dateLabel?: string;
  /**
   * Band color of a range: default = bg/selected (Date Range Picker); period = viz/seq/teal-1, the
   * view period (A) in the Period Pair Picker.
   */
  tone?: 'default' | 'period';
}

/**
 * Figma Calendar Day. One day button in the Date Range Picker grid. Disabled = a day with no
 * data or after today (not selectable).
 */
export function CalendarDay({
  day,
  selection = 'none',
  today = false,
  outside = false,
  blocked = false,
  dateLabel,
  tone = 'default',
  disabled,
  className,
  ...props
}: CalendarDayProps) {
  const filled = selection === 'range-start' || selection === 'range-end' || selection === 'single';
  const compare = COMPARE.has(selection);
  const ringed = compare && selection !== 'compare-in';
  const band = blocked ? undefined : BAND_CLASS[selection];
  const muted = outside || blocked || disabled;

  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'group/day relative flex h-(--ak-size-control-md) w-(--ak-size-control-lg) shrink-0 cursor-pointer items-center justify-center outline-hidden disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      {band ? (
        <span
          aria-hidden
          className={cn(
            'absolute inset-y-ak-2',
            compare && 'bg-ak-viz-period-compare-fill',
            !compare && (tone === 'period' ? 'bg-ak-viz-seq-teal-1' : 'bg-ak-bg-selected'),
            band,
          )}
        />
      ) : null}
      {blocked ? (
        <span aria-hidden className="absolute inset-x-0 inset-y-ak-2 bg-ak-bg-surface-muted" />
      ) : null}
      <span
        aria-hidden
        className={cn(
          'absolute top-ak-2 left-ak-4 size-ak-32 rounded-(--ak-radius-full) transition-colors duration-150 ease-out group-focus-visible/day:shadow-ak-focus-ring motion-reduce:transition-none',
          filled && 'bg-ak-action-primary',
          ringed &&
            'border-(length:--ak-stroke-icon) border-ak-viz-period-compare-ink bg-ak-bg-surface',
          // Figma Blocked (964:7648) has no Today ring: a blocked today is drawn as Blocked.
          !filled &&
            !ringed &&
            !blocked &&
            today &&
            'border-(length:--ak-stroke-icon) border-ak-border-selected',
          !filled &&
            selection === 'none' &&
            !muted &&
            'group-hover/day:bg-ak-action-secondary-hover',
        )}
      />
      {dateLabel ? <span className="sr-only">{dateLabel}</span> : null}
      <span
        aria-hidden={dateLabel ? true : undefined}
        className={cn(
          'relative',
          filled && 'text-ak-label-s-strong text-ak-text-on-action',
          ringed && 'text-ak-label-s-strong text-ak-text-primary',
          !filled && !ringed && 'text-ak-label-s',
          !filled && (outside || blocked) && 'text-ak-text-tertiary',
          !filled && !outside && !blocked && disabled && 'text-ak-text-disabled',
          !filled && !muted && selection === 'in-range' && 'text-ak-text-action',
          !ringed && !muted && selection === 'compare-in' && 'text-ak-text-primary',
          !filled && !muted && selection === 'none' && 'text-ak-text-primary',
        )}
      >
        {day}
      </span>
      {blocked ? (
        // Figma Strike 18×1 at (11, 18): centered across, top at the cell's middle line.
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 h-(--ak-border-width-thin) w-4.5 -translate-x-1/2 bg-ak-text-tertiary"
        />
      ) : null}
    </button>
  );
}
