'use client';

import { useState } from 'react';

import { Popover } from '@base-ui/react/popover';

import { IconButton } from '@/components/controls/icon-button';
import { cn } from '@/lib/utils';

import type { DateRange } from './date-range';
import { DateRangePopup, PickerPopup } from './date-range-popup';
import { type PeriodPair, PeriodPairPicker } from './period-pair-picker';

interface CalendarButtonProps {
  /** Accessible name (aria-label). Figma: "비교 기준 기간 바꾸기". */
  label?: string;
  /** Selected period. Use with onValueChange (controlled). */
  value?: DateRange;
  /** Initial period when uncontrolled. */
  defaultValue?: DateRange;
  /** Called with the new period when the picker's Apply is pressed. */
  onValueChange?: (range: DateRange) => void;
  /** Open state of the picker. Use with onOpenChange (controlled). */
  open?: boolean;
  /** Initially open (Figma State=Open). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** Days of the viewed period: struck through (Blocked), the two periods cannot overlap. */
  isDateBlocked?: (date: Date) => boolean;
  /** Picker Show helper. Figma: "이 표에만 적용 · 기본은 직전 7일\n취소선 날짜 = 조회 기간(겹칠 수 없음)". */
  helper?: string;
  today?: Date;
  className?: string;
}

/**
 * Figma Calendar Button (1162:6872) Scope=비교 기간: a calendar icon button that changes the
 * comparison period only (Figma: kept in reserve, no screen uses it since 12/15). Looks like Icon Button Outline (36, radius 12,
 * calendar 16); Open keeps the Pressed fill (action/secondary-pressed). A click opens the Date
 * Range Picker 8px below, right edges aligned. Cancel, Apply, a second click or Esc closes.
 */
export function CalendarButton({
  label = '비교 기준 기간 바꾸기',
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ...picker
}: CalendarButtonProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const range = value ?? innerValue;
  const isOpen = open ?? innerOpen;

  const setOpen = (next: boolean) => {
    setInnerOpen(next);
    onOpenChange?.(next);
  };

  const apply = (next: DateRange) => {
    setInnerValue(next);
    onValueChange?.(next);
    setOpen(false);
  };

  return (
    <Popover.Root open={isOpen} onOpenChange={(next) => setOpen(next)}>
      <Popover.Trigger
        render={
          <IconButton
            icon="calendar"
            label={label}
            className={cn('data-popup-open:bg-ak-action-secondary-pressed', className)}
          />
        }
      />
      <DateRangePopup
        label={`${label} 선택`}
        value={range}
        onApply={apply}
        onCancel={() => setOpen(false)}
        {...picker}
      />
    </Popover.Root>
  );
}

interface PeriodCalendarButtonProps {
  /** Accessible name (aria-label). */
  label?: string;
  /** The two periods the page shows; the picker opens on them. */
  value: PeriodPair;
  /** Called with both periods when the picker's 적용 is pressed. */
  onValueChange?: (pair: PeriodPair) => void;
  /** Initially open (Figma 열린 상태 1446:9106). */
  defaultOpen?: boolean;
  minDate?: Date;
  maxDate?: Date;
  today?: Date;
}

/**
 * Figma Calendar Button Scope=조회·비교 기간 (1433:9010): one button that picks the view and the
 * compare period together, at the right end of 메인's Page Header and of the detail pages' Detail
 * Controls. Icon Button Outline (36, radius 12, calendar 16); open keeps the Pressed fill. A click
 * opens the Period Pair Picker 8 below, right edges aligned; 취소, 적용, a second click or Esc
 * closes it. The picker starts again from `value` each time it opens.
 */
export function PeriodCalendarButton({
  label = '조회 기간과 비교 기간 바꾸기',
  value,
  onValueChange,
  defaultOpen = false,
  ...picker
}: PeriodCalendarButtonProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Popover.Root open={open} onOpenChange={(next) => setOpen(next)}>
      <Popover.Trigger
        render={
          <IconButton
            icon="calendar"
            label={label}
            className="data-popup-open:bg-ak-action-secondary-pressed"
          />
        }
      />
      <PickerPopup label="조회 기간과 비교 기간 선택">
        <PeriodPairPicker
          defaultValue={value}
          onApply={(pair) => {
            onValueChange?.(pair);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
          {...picker}
        />
      </PickerPopup>
    </Popover.Root>
  );
}
