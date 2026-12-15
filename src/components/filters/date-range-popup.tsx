'use client';

import { type ReactNode, useRef } from 'react';

import { Popover } from '@base-ui/react/popover';

import type { DateRange, PeriodUnit } from './date-range';
import { DateRangePicker } from './date-range-picker';

// Popover motion (Figma doc rule): 120ms in, 80ms out, moving 4px up; none with reduced motion.
const POPUP_CLASS =
  'transition duration-120 ease-out outline-hidden data-ending-style:-translate-y-ak-4 data-ending-style:opacity-0 data-ending-style:duration-80 data-starting-style:-translate-y-ak-4 data-starting-style:opacity-0 motion-reduce:transition-none';

/** FocusOptions.focusVisible (Chrome, Firefox) is not in the TypeScript DOM types yet. */
interface FocusVisibleOptions extends FocusOptions {
  focusVisible?: boolean;
}

interface PickerPopupProps {
  /** Accessible name of the popup, e.g. "조회 기간 선택". */
  label: string;
  /** The picker panel. */
  children: ReactNode;
}

/**
 * A picker popup 8px under its trigger, right edges aligned (Figma, so a picker in the right of
 * the header is not cut off): the Date Range Picker of a Date Range Field or Calendar Button, or
 * the Period Pair Picker. Must be inside a Popover.Root.
 */
export function PickerPopup({ label, children }: PickerPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Popover.Portal>
      <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
        <Popover.Popup
          ref={popupRef}
          aria-label={label}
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
          {children}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  );
}

export interface DateRangePopupProps {
  /** Accessible name of the popup, e.g. "조회 기간 선택". */
  label: string;
  /** Range shown when the picker opens. */
  value?: DateRange;
  onApply: (range: DateRange) => void;
  onCancel: () => void;
  unit?: PeriodUnit;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  isDateBlocked?: (date: Date) => boolean;
  helper?: string;
  warning?: string;
  today?: Date;
}

/** The Date Range Picker popup of a Date Range Field or Calendar Button (PickerPopup). */
export function DateRangePopup({
  label,
  value,
  onApply,
  onCancel,
  ...picker
}: DateRangePopupProps) {
  return (
    <PickerPopup label={label}>
      <DateRangePicker defaultValue={value} onApply={onApply} onCancel={onCancel} {...picker} />
    </PickerPopup>
  );
}
