'use client';

import { useRef, useState } from 'react';

import { Popover } from '@base-ui/react/popover';

import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { type DateRange, formatRange, type PeriodUnit } from './date-range';
import { DateRangePicker } from './date-range-picker';

// Figma Date Range Field (291:186). Height 36, hugs its text, padding left 12 · right 16, gap 8,
// radius 12, 1px border/subtle (Select uses border/control; kept as in Figma), AK/Label/M,
// calendar 16 in icon/secondary. Open (399:3166) keeps AK/Focus/Ring on the field while the picker
// is open (Select Open has no ring in Figma, so only this field shows it).
const TRIGGER_CLASS =
  'inline-flex h-(--ak-size-control-md) shrink-0 text-left cursor-pointer items-center justify-center gap-ak-8 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface pr-ak-16 pl-ak-12 text-ak-label-m whitespace-nowrap text-ak-text-primary transition-colors duration-150 ease-out outline-hidden select-none focus-visible:shadow-ak-focus-ring data-popup-open:shadow-ak-focus-ring motion-reduce:transition-none not-data-popup-open:hover:bg-ak-action-secondary-hover';

// Popover motion (Figma doc rule): 120ms in, 80ms out, moving 4px up; none with reduced motion.
const POPUP_CLASS =
  'transition duration-120 ease-out outline-hidden data-ending-style:-translate-y-ak-4 data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:-translate-y-ak-4 data-starting-style:opacity-0 motion-reduce:transition-none';

/** FocusOptions.focusVisible (Chrome, Firefox) is not in the TypeScript DOM types yet. */
interface FocusVisibleOptions extends FocusOptions {
  focusVisible?: boolean;
}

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
  today,
  className,
}: DateRangeFieldProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const popupRef = useRef<HTMLDivElement>(null);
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
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Popover.Popup
            ref={popupRef}
            aria-label={`${label} 선택`}
            // Focus the day in the tab order (selected start, today or first open day) rather than
            // the previous-month button, which has no ring in Figma (392:1855). Focused here so the
            // ring shows only when opened by keyboard (the day has no ring in Figma either).
            initialFocus={(openType) => {
              const day = popupRef.current?.querySelector<HTMLElement>(
                '[role="grid"] button[tabindex="0"]',
              );
              if (!day) return true;
              const options: FocusVisibleOptions = {
                preventScroll: true,
                focusVisible: openType === 'keyboard',
              };
              requestAnimationFrame(() => day.focus(options));
              return false;
            }}
            className={POPUP_CLASS}
          >
            <DateRangePicker
              defaultValue={range}
              unit={unit}
              minDate={minDate}
              maxDate={maxDate}
              isDateDisabled={isDateDisabled}
              today={today}
              onApply={apply}
              onCancel={() => setOpen(false)}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
