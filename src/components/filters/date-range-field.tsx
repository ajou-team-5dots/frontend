'use client';

import { useState } from 'react';

import { Popover } from '@base-ui/react/popover';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { type DateRange, formatRange, type PeriodUnit } from './date-range';
import { DateRangePopup } from './date-range-popup';

// Figma Date Range Field (291:186). Height 36, hugs its text, padding left 12 · right 16, gap 8,
// radius 12, 1px border/subtle (Select uses border/control; kept as in Figma), AK/Label/M,
// calendar 16 in icon/secondary. Open (399:3166) keeps AK/Focus/Ring on the field while the picker
// is open (Select Open has no ring in Figma, so only this field shows it).
const TRIGGER_CLASS =
  'inline-flex h-(--ak-size-control-md) shrink-0 text-left cursor-pointer items-center justify-center gap-ak-8 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface pr-ak-16 pl-ak-12 text-ak-label-m whitespace-nowrap text-ak-text-primary transition-colors duration-150 ease-out outline-hidden select-none focus-visible:shadow-ak-focus-ring data-popup-open:shadow-ak-focus-ring motion-reduce:transition-none not-data-popup-open:hover:bg-ak-action-secondary-hover';

interface DateRangeFieldProps {
  /** Selected period. Use with onValueChange (controlled). */
  value?: DateRange;
  /** Initial period when uncontrolled. */
  defaultValue?: DateRange;
  /** Called with the new period when the picker's Apply is pressed. */
  onValueChange?: (range: DateRange) => void;
  /** Screen reader prefix before the period text. */
  label?: string;
  /** Open state of the picker. Use with onOpenChange (controlled). */
  open?: boolean;
  /** Initially open (Figma State=Open). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Passed to the Date Range Picker. */
  unit?: PeriodUnit;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  isDateBlocked?: (date: Date) => boolean;
  /** Picker Show helper, e.g. "메인 · 던전 · 몬스터 화면 모두 이 기간으로 집계합니다". */
  helper?: string;
  /** Picker Show warning. */
  warning?: string;
  today?: Date;
  className?: string;
}

/**
 * Figma Date Range Field. Shows the selected period ("11.10 – 11.16 · 7일"); a click opens the
 * Date Range Picker 8px below, right edges aligned. Cancel, Apply, a second click or Esc closes.
 */
export function DateRangeField({
  value,
  defaultValue,
  onValueChange,
  label = '조회 기간',
  open,
  defaultOpen = false,
  onOpenChange,
  unit,
  minDate,
  maxDate,
  isDateDisabled,
  isDateBlocked,
  helper,
  warning,
  today,
  className,
}: DateRangeFieldProps) {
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
      <Popover.Trigger className={cn(TRIGGER_CLASS, className)}>
        <Icon name="calendar" size={16} className="shrink-0 text-ak-icon-secondary" />
        <span>
          <span className="sr-only">{label} </span>
          {range ? formatRange(range) : '기간 선택'}
        </span>
      </Popover.Trigger>
      <DateRangePopup
        label={`${label} 선택`}
        value={range}
        onApply={apply}
        onCancel={() => setOpen(false)}
        unit={unit}
        minDate={minDate}
        maxDate={maxDate}
        isDateDisabled={isDateDisabled}
        isDateBlocked={isDateBlocked}
        helper={helper}
        warning={warning}
        today={today}
      />
    </Popover.Root>
  );
}
