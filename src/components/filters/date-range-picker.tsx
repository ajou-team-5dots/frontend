'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/controls/button';
import { IconButton } from '@/components/controls/icon-button';
import { HintTooltip } from '@/components/display/tooltip';
import { Icon } from '@/components/foundation/icon';
import { cn } from '@/lib/utils';

import { CalendarDay, type CalendarDaySelection } from './calendar-day';
import {
  addDays,
  addMonths,
  compareDay,
  type DateRange,
  formatFullDate,
  formatMonthTitle,
  formatRange,
  isSameDay,
  isSameMonth,
  monthWeeks,
  type PeriodUnit,
  startOfMonth,
  startOfWeek,
  toDay,
} from './date-range';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const KEY_STEP: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/** The range being picked. end is null after the first click. */
interface Draft {
  start: Date;
  end: Date | null;
}

const selectionOf = (day: Date, draft: Draft | null): CalendarDaySelection => {
  if (!draft) return 'none';
  const end = draft.end ?? draft.start;
  if (isSameDay(draft.start, end)) return isSameDay(day, end) ? 'single' : 'none';
  if (isSameDay(day, draft.start)) return 'range-start';
  if (isSameDay(day, end)) return 'range-end';
  return compareDay(day, draft.start) > 0 && compareDay(day, end) < 0 ? 'in-range' : 'none';
};

interface DateRangePickerProps {
  /** Range shown when the picker opens. */
  defaultValue?: DateRange | null;
  /** Comparison unit. 'week' selects the whole week (Sunday–Saturday) of the clicked day. */
  unit?: PeriodUnit;
  /** First day with data. Earlier days and months are disabled. */
  minDate?: Date;
  /** Last day with data. Later days and months are disabled. */
  maxDate?: Date;
  /** Other days without data. */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * Figma Calendar Day Type=Blocked: days of the other period (the viewed period while picking
   * the comparison period). Struck through and not selectable.
   */
  isDateBlocked?: (date: Date) => boolean;
  /**
   * Figma Show helper + Helper: one or two lines (AK/Caption, text/secondary) at the bottom on
   * what the period applies to. "\n" breaks the line between phrases.
   */
  helper?: string;
  /**
   * Figma Show warning + Warning: info icon (status/warning) and AK/Caption above the buttons,
   * e.g. when applying would move the comparison period. "\n" breaks the line between words.
   */
  warning?: string;
  /**
   * Figma Hint=Next month: Tooltip Type=Hint on the next-month button while it is off (no later
   * data). The button stays focusable so the hint can be read.
   */
  nextHint?: string;
  /** Marks today (Figma Calendar Day Type=Today). Defaults to the current date. */
  today?: Date;
  onApply?: (range: DateRange) => void;
  onCancel?: () => void;
  className?: string;
}

/**
 * Figma Date Range Picker (1027:4424). Month navigation, weekday row, day grid, then an optional
 * warning, a summary with Cancel/Apply and an optional helper. First click = start, second click
 * = end, the days between get the band. Arrow keys move between days and skip days without data
 * or blocked days. Width 328, padding 16, gap 12, radius 12, 1px border/subtle, bg/surface,
 * AK/Elevation/1.
 */
export function DateRangePicker({
  defaultValue = null,
  unit = 'day',
  minDate,
  maxDate,
  isDateDisabled,
  isDateBlocked,
  helper,
  warning,
  nextHint = '가장 최근 기간입니다',
  today = new Date(),
  onApply,
  onCancel,
  className,
}: DateRangePickerProps) {
  const [draft, setDraft] = useState<Draft | null>(defaultValue);
  const [month, setMonth] = useState(() => startOfMonth(defaultValue?.end ?? maxDate ?? today));
  const [focusDate, setFocusDate] = useState<Date | null>(null);
  const dayRefs = useRef(new Map<number, HTMLButtonElement>());
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current || !focusDate) return;
    moveFocus.current = false;
    dayRefs.current.get(toDay(focusDate).getTime())?.focus();
  }, [focusDate, month]);

  const weeks = monthWeeks(month);
  const isOutside = (day: Date) => !isSameMonth(day, month);
  const isNoData = (day: Date) =>
    (minDate !== undefined && compareDay(day, minDate) < 0) ||
    (maxDate !== undefined && compareDay(day, maxDate) > 0) ||
    (isDateDisabled?.(day) ?? false);
  const isBlocked = (day: Date) => !isNoData(day) && (isDateBlocked?.(day) ?? false);
  const isUnavailable = (day: Date) => isNoData(day) || isBlocked(day);
  const isSelectable = (day: Date) => !isOutside(day) && !isUnavailable(day);

  const canGoPrevious = minDate === undefined || compareDay(month, startOfMonth(minDate)) > 0;
  const canGoNext = maxDate === undefined || compareDay(month, startOfMonth(maxDate)) < 0;

  // The one day in the tab order: the focused day, else the start, today or the first open day.
  const monthDays = weeks.flat().filter(isSelectable);
  const tabDay =
    [focusDate, draft?.start, today].find(
      (day): day is Date => !!day && monthDays.some((d) => isSameDay(d, day)),
    ) ?? monthDays[0];

  // A range may not cross a Blocked day (the two periods cannot overlap).
  const hasBlocked = (from: Date, to: Date) => {
    for (let day = from; compareDay(day, to) <= 0; day = addDays(day, 1)) {
      if (isBlocked(day)) return true;
    }
    return false;
  };

  // A pick whose range would cross a Blocked day starts a new range at that day instead.
  const pick = (day: Date) => {
    setFocusDate(day);
    if (unit === 'week') {
      const start = startOfWeek(day);
      const end = addDays(start, 6);
      setDraft(hasBlocked(start, end) ? { start: day, end: null } : { start, end });
    } else if (!draft || draft.end) {
      setDraft({ start: day, end: null });
    } else {
      const [start, end] =
        compareDay(day, draft.start) < 0 ? [day, draft.start] : [draft.start, day];
      setDraft(hasBlocked(start, end) ? { start: day, end: null } : { start, end });
    }
  };

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEP[event.key];
    if (!step || !tabDay) return;
    event.preventDefault();
    // From the day in the tab order, not focusDate: after the month buttons change the month,
    // focusDate may still be a day of the previous month.
    let next = addDays(tabDay, step);
    // Skip days without data, up to a month away.
    for (let i = 0; i < 31 && isUnavailable(next); i += 1) next = addDays(next, step);
    if (isUnavailable(next)) return;
    moveFocus.current = true;
    if (!isSameMonth(next, month)) setMonth(startOfMonth(next));
    setFocusDate(next);
  };

  const apply = () => {
    if (draft) onApply?.({ start: draft.start, end: draft.end ?? draft.start });
  };

  return (
    <div
      className={cn(
        'flex w-82 flex-col items-center gap-ak-12 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-16 shadow-ak-elevation-1',
        className,
      )}
    >
      <div className="flex w-full items-center">
        <IconButton
          icon="chevron-left"
          label="이전 달"
          disabled={!canGoPrevious}
          onClick={() => setMonth(addMonths(month, -1))}
        />
        <p
          aria-live="polite"
          className="flex-1 text-center text-ak-label-m-strong text-ak-text-primary"
        >
          {formatMonthTitle(month)}
        </p>
        {/* Always the same node, so keyboard focus stays on it when the last month turns it off:
            only aria-disabled (IconButton ignores the click) and the hint change. */}
        <HintTooltip text={nextHint} disabled={canGoNext || !nextHint}>
          <IconButton
            icon="chevron-right"
            label="다음 달"
            aria-disabled={!canGoNext || undefined}
            onClick={() => setMonth(addMonths(month, 1))}
          />
        </HintTooltip>
      </div>

      <div
        role="grid"
        // Focus stays on the day buttons (roving tabindex); the grid itself is not a tab stop.
        tabIndex={-1}
        aria-label={formatMonthTitle(month)}
        onKeyDown={onGridKeyDown}
        className="flex flex-col gap-ak-12"
      >
        <div role="rowgroup">
          <div role="row" className="flex">
            {WEEKDAYS.map((weekday) => (
              <div
                key={weekday}
                role="columnheader"
                className="flex h-ak-20 w-(--ak-size-control-lg) items-center justify-center text-ak-caption text-ak-text-secondary"
              >
                {weekday}
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup" className="flex flex-col gap-ak-2">
          {weeks.map((week) => (
            <div key={week[0].getTime()} role="row" className="flex">
              {week.map((day) => {
                const selection = selectionOf(day, draft);
                const key = day.getTime();
                return (
                  <div key={key} role="gridcell" aria-selected={selection !== 'none'}>
                    <CalendarDay
                      ref={(node) => {
                        if (node) dayRefs.current.set(key, node);
                        else dayRefs.current.delete(key);
                      }}
                      day={day.getDate()}
                      selection={selection}
                      today={isSameDay(day, today)}
                      // Figma: an outside day without data is Disabled, not Outside.
                      outside={isOutside(day) && !isNoData(day)}
                      blocked={!isOutside(day) && isBlocked(day)}
                      disabled={!isSelectable(day)}
                      dateLabel={formatFullDate(day)}
                      aria-current={isSameDay(day, today) ? 'date' : undefined}
                      tabIndex={tabDay && isSameDay(day, tabDay) ? 0 : -1}
                      onClick={() => pick(day)}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden className="h-px w-full bg-ak-border-subtle" />

      {warning ? (
        <p role="status" className="flex w-full items-start gap-ak-8">
          <Icon name="info" size={16} className="shrink-0 text-ak-status-warning" />
          <span className="min-w-0 flex-1 text-ak-caption whitespace-pre-line text-ak-text-primary">
            {warning}
          </span>
        </p>
      ) : null}

      <div className="flex w-full items-center gap-ak-8">
        <div className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
          <span className="text-ak-caption text-ak-text-secondary">선택 기간</span>
          <span aria-live="polite" className="text-ak-label-m-strong text-ak-text-primary">
            {draft ? formatRange({ start: draft.start, end: draft.end ?? draft.start }) : '-'}
          </span>
        </div>
        <Button variant="secondary" onClick={onCancel}>
          취소
        </Button>
        <Button variant="primary" disabled={!draft} onClick={apply}>
          적용
        </Button>
      </div>

      {helper ? (
        <p className="w-full text-ak-caption whitespace-pre-line text-ak-text-secondary">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
