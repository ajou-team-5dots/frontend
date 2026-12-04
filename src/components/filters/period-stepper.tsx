'use client';

import { useState } from 'react';

import { IconButton } from '@/components/controls/icon-button';
import { cn } from '@/lib/utils';

import { type DateRange, type PeriodUnit, shiftRange } from './date-range';
import { DateRangeField } from './date-range-field';

/** Figma Boundary. Start = first period (no previous), End = last period (no next). */
export type PeriodBoundary = 'none' | 'start' | 'end';

interface PeriodStepperProps {
  /** Accessible name of the group (e.g. "조회 기간"). Also read before the period text. */
  label: string;
  /** Selected period. Use with onValueChange (controlled). */
  value?: DateRange;
  /** Initial period when uncontrolled. */
  defaultValue?: DateRange;
  /** Called with the moved period (previous/next) or the period applied in the picker. */
  onValueChange?: (range: DateRange) => void;
  /** Figma Boundary. Disables the button that would leave the data range. */
  boundary?: PeriodBoundary;
  /** Passed to the Date Range Field picker. */
  unit?: PeriodUnit;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  today?: Date;
  className?: string;
}

/**
 * Figma Period Stepper (291:232). [previous] [Date Range Field] [next], gap 6. Previous/next move
 * the period by its own length (one day, one week, ...). Icon Buttons are Outline 36×36.
 */
export function PeriodStepper({
  label,
  value,
  defaultValue,
  onValueChange,
  boundary = 'none',
  unit,
  minDate,
  maxDate,
  isDateDisabled,
  today,
  className,
}: PeriodStepperProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const range = value ?? innerValue;

  const change = (next: DateRange) => {
    setInnerValue(next);
    onValueChange?.(next);
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-ak-6', className)}
    >
      <IconButton
        icon="chevron-left"
        label="이전 기간"
        disabled={boundary === 'start' || !range}
        onClick={() => range && change(shiftRange(range, -1))}
      />
      <DateRangeField
        label={label}
        value={range}
        onValueChange={change}
        unit={unit}
        minDate={minDate}
        maxDate={maxDate}
        isDateDisabled={isDateDisabled}
        today={today}
      />
      <IconButton
        icon="chevron-right"
        label="다음 기간"
        disabled={boundary === 'end' || !range}
        onClick={() => range && change(shiftRange(range, 1))}
      />
    </div>
  );
}
