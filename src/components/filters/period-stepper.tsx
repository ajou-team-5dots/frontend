'use client';

import { useState } from 'react';

import { IconButton } from '@/components/controls/icon-button';
import { HintTooltip } from '@/components/display/tooltip';
import { cn } from '@/lib/utils';

import { type DateRange, type PeriodUnit, shiftRange } from './date-range';
import { DateRangeField } from './date-range-field';

/**
 * Figma Boundary. Start = earliest data (no previous), End = the period with today (no next),
 * Both = neither.
 */
export type PeriodBoundary = 'none' | 'start' | 'end' | 'both';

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
  /** Picker Show helper (Figma header picker: "메인 · 던전 · 몬스터 화면 모두 이 기간으로 집계합니다"). */
  helper?: string;
  /** Picker Show warning. */
  warning?: string;
  /**
   * Figma Hint=Next: Tooltip Type=Hint under the disabled next button (End, Both), right-aligned.
   * The button stays focusable (aria-disabled) so the hint can be read. Empty string = no hint.
   */
  nextHint?: string;
  today?: Date;
  className?: string;
}

/**
 * Figma Period Stepper (291:232). [previous] [Date Range Field] [next], gap 6. Previous/next move
 * the period by its own length (7 days by 7, 10 days by 10). Icon Buttons are Outline 36×36.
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
  helper,
  warning,
  nextHint = '가장 최근 기간입니다',
  today,
  className,
}: PeriodStepperProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const range = value ?? innerValue;

  const change = (next: DateRange) => {
    setInnerValue(next);
    onValueChange?.(next);
  };
  const noPrevious = boundary === 'start' || boundary === 'both' || !range;
  const noNext = boundary === 'end' || boundary === 'both' || !range;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-ak-6', className)}
    >
      <IconButton
        icon="chevron-left"
        label="이전 기간"
        disabled={noPrevious}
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
        helper={helper}
        warning={warning}
        today={today}
      />
      {/* Always the same node, so keyboard focus stays on it when stepping onto the last period:
          only aria-disabled (IconButton ignores the click) and the hint change. */}
      <HintTooltip text={nextHint} disabled={!noNext || !range || !nextHint}>
        <IconButton
          icon="chevron-right"
          label="다음 기간"
          aria-disabled={noNext || undefined}
          onClick={() => range && change(shiftRange(range, 1))}
        />
      </HintTooltip>
    </div>
  );
}
