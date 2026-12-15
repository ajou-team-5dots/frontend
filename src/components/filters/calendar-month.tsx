'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import { IconButton } from '@/components/controls/icon-button';
import { HintTooltip } from '@/components/display/tooltip';

import { CalendarDay, type CalendarDaySelection } from './calendar-day';
import {
  addDays,
  addMonths,
  compareDay,
  formatFullDate,
  formatMonthTitle,
  isSameDay,
  isSameMonth,
  monthWeeks,
  startOfMonth,
  toDay,
} from './date-range';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const KEY_STEP: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

export interface CalendarMonthProps {
  /** First day of the month shown. */
  month: Date;
  onMonthChange: (month: Date) => void;
  /** First day with data. Earlier days and months are disabled. */
  minDate?: Date;
  /** Last day with data. Later days and months are disabled. */
  maxDate?: Date;
  /** Other days that cannot be picked (no data, or outside what this calendar may pick). */
  isDateDisabled?: (date: Date) => boolean;
  /** Figma Calendar Day Type=Blocked: days of the other period, struck through. */
  isDateBlocked?: (date: Date) => boolean;
  /**
   * Why a day cannot be picked, read by screen readers (aria-description): a Blocked day, or a day
   * isDateDisabled turns off. Days outside minDate–maxDate read "데이터가 없는 날짜".
   */
  blockedDescription?: (date: Date) => string;
  disabledDescription?: (date: Date) => string;
  /** How each day is drawn (Calendar Day selection). */
  selectionOf: (date: Date) => CalendarDaySelection;
  /** The day in the tab order when it is in this month (the picked start), before today. */
  anchor?: Date | null;
  /** Band color of the selected range (Calendar Day tone). */
  tone?: 'default' | 'period';
  /** Hint on the next-month button while it is off (Figma Hint=Next month). */
  nextHint?: string;
  today: Date;
  onPick: (date: Date) => void;
}

/**
 * The month part of the Date Range Picker and the Period Pair Picker (Figma 1027:4424, 1432:9134):
 * the month row (previous · 2026년 11월 · next, 36 high) and the day grid (weekday row 20, weeks
 * of Calendar Day 40×36, 2 apart, 12 below the weekday row). Returns the two as siblings, so the
 * picker's own gap (12) sits between them. Arrow keys move between the days that can be picked
 * (roving tabindex), crossing into the next or previous month.
 */
export function CalendarMonth({
  month,
  onMonthChange,
  minDate,
  maxDate,
  isDateDisabled,
  isDateBlocked,
  blockedDescription = () => '다른 기간과 겹치는 날짜',
  disabledDescription,
  selectionOf,
  anchor,
  tone,
  nextHint = '가장 최근 기간입니다',
  today,
  onPick,
}: CalendarMonthProps) {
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
  const isOutsideData = (day: Date) =>
    (minDate !== undefined && compareDay(day, minDate) < 0) ||
    (maxDate !== undefined && compareDay(day, maxDate) > 0);
  const isNoData = (day: Date) => isOutsideData(day) || (isDateDisabled?.(day) ?? false);
  const isBlocked = (day: Date) => !isNoData(day) && (isDateBlocked?.(day) ?? false);
  const isUnavailable = (day: Date) => isNoData(day) || isBlocked(day);
  const isSelectable = (day: Date) => !isOutside(day) && !isUnavailable(day);

  /** Why a day of this month cannot be picked; undefined for a day that can. */
  const reasonOf = (day: Date): string | undefined => {
    if (isOutside(day)) return undefined;
    if (isOutsideData(day)) return '데이터가 없는 날짜';
    if (isNoData(day)) return disabledDescription?.(day);
    return isBlocked(day) ? blockedDescription(day) : undefined;
  };

  const canGoPrevious = minDate === undefined || compareDay(month, startOfMonth(minDate)) > 0;
  const canGoNext = maxDate === undefined || compareDay(month, startOfMonth(maxDate)) < 0;

  // The one day in the tab order: the focused day, else the anchor, today or the first open day.
  const monthDays = weeks.flat().filter(isSelectable);
  const tabDay =
    [focusDate, anchor, today].find(
      (day): day is Date => !!day && monthDays.some((d) => isSameDay(d, day)),
    ) ?? monthDays[0];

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
    if (!isSameMonth(next, month)) onMonthChange(startOfMonth(next));
    setFocusDate(next);
  };

  return (
    <>
      <div className="flex w-full items-center">
        <IconButton
          icon="chevron-left"
          label="이전 달"
          disabled={!canGoPrevious}
          onClick={() => onMonthChange(addMonths(month, -1))}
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
            onClick={() => onMonthChange(addMonths(month, 1))}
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
                const selection = selectionOf(day);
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
                      aria-description={reasonOf(day)}
                      tone={tone}
                      aria-current={isSameDay(day, today) ? 'date' : undefined}
                      tabIndex={tabDay && isSameDay(day, tabDay) ? 0 : -1}
                      onClick={() => {
                        setFocusDate(day);
                        onPick(day);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
