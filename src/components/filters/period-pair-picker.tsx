'use client';

import { useState } from 'react';

import { Button } from '@/components/controls/button';
import { PERIOD_SWATCH } from '@/components/display/period-legend';
import { cn } from '@/lib/utils';

import type { CalendarDaySelection } from './calendar-day';
import { CalendarMonth } from './calendar-month';
import {
  addDays,
  compareDay,
  countDays,
  type DateRange,
  formatRange,
  isSameDay,
  startOfMonth,
} from './date-range';

/** The view period (A) and the compare period (B, null = nothing before A to compare with). */
export interface PeriodPair {
  view: DateRange;
  compare: DateRange | null;
}

/** The view being picked: end is null after the first click. */
interface ViewDraft {
  start: Date;
  end: Date | null;
}

const inRange = (day: Date, range: DateRange) =>
  compareDay(day, range.start) >= 0 && compareDay(day, range.end) <= 0;

/**
 * The compare period the picker (and the page, period.ts) falls back to: the same number of days
 * right before the view. null when they do not all have data (never cut shorter than the view).
 */
export function defaultCompareOf(view: DateRange, minDate?: Date): DateRange | null {
  const end = addDays(view.start, -1);
  const start = addDays(end, -(countDays(view) - 1));
  return minDate && compareDay(start, minDate) < 0 ? null : { start, end };
}

/** Same first and last day (or both null). */
export const sameRange = (a: DateRange | null, b: DateRange | null) =>
  a === b || (!!a && !!b && isSameDay(a.start, b.start) && isSameDay(a.end, b.end));

const viewSelection = (day: Date, draft: ViewDraft): CalendarDaySelection => {
  const end = draft.end ?? draft.start;
  if (isSameDay(draft.start, end)) return isSameDay(day, end) ? 'single' : 'none';
  if (isSameDay(day, draft.start)) return 'range-start';
  if (isSameDay(day, end)) return 'range-end';
  return inRange(day, { start: draft.start, end }) ? 'in-range' : 'none';
};

const compareSelection = (day: Date, compare: DateRange | null): CalendarDaySelection => {
  if (!compare || !inRange(day, compare)) return 'none';
  if (isSameDay(compare.start, compare.end)) return 'compare-single';
  if (isSameDay(day, compare.start)) return 'compare-start';
  if (isSameDay(day, compare.end)) return 'compare-end';
  return 'compare-in';
};

interface PeriodPairPickerProps {
  /** The two periods when the picker opens. */
  defaultValue: PeriodPair;
  /** First day with data. */
  minDate?: Date;
  /** Last day with data (today): later days are disabled in both calendars. */
  maxDate?: Date;
  today?: Date;
  onApply?: (pair: PeriodPair) => void;
  onCancel?: () => void;
  className?: string;
}

/** One calendar column: the period's swatch and name, its range, then the month. */
function PeriodColumn({
  name,
  swatch,
  range,
  children,
}: {
  name: string;
  swatch: string;
  range: string;
  children: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={name} className="flex w-70 flex-col items-center gap-ak-12">
      <div className="flex w-full flex-col items-start gap-ak-4">
        <div className="flex items-center gap-ak-6">
          <span aria-hidden className={cn('size-ak-12 shrink-0 rounded-xs', swatch)} />
          <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
            {name}
          </span>
        </div>
        <span aria-live="polite" className="text-ak-label-m-strong text-ak-text-primary">
          {range}
        </span>
      </div>
      {children}
    </div>
  );
}

/**
 * Figma Period Pair Picker (1432:9134): the view period (조회 기간) and the compare period (비교
 * 기간) side by side, opened from the Calendar Button Scope=조회·비교 기간. The view is picked as a
 * range (first click = start, second = end); once it is whole, the compare period moves to the
 * same number of days right before it. A click in the compare calendar moves the compare period
 * there, keeping the view's number of days (from that day, or ending on it when that would cross
 * the view). Days no such range can hold are Blocked (struck through): the view's days, the days
 * after it and the first days of the data, so B never overlaps A, comes before it and is never cut
 * (period.ts and the backend keep the same rules). Without such days B is null (비교 기간 없음).
 * Panel: padding 20, gap 16, calendars 24 apart over a 1px border/subtle divider, a 1px divider,
 * then the helper and 취소 · 적용. Radius 12, 1px border/subtle, bg/surface, AK/Elevation/1.
 */
export function PeriodPairPicker({
  defaultValue,
  minDate,
  maxDate,
  today = new Date(),
  onApply,
  onCancel,
  className,
}: PeriodPairPickerProps) {
  const [view, setView] = useState<ViewDraft>(defaultValue.view);
  const [compare, setCompare] = useState<DateRange | null>(defaultValue.compare);
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(defaultValue.view.end));
  const [compareMonth, setCompareMonth] = useState(() =>
    startOfMonth(defaultValue.compare?.end ?? defaultValue.view.start),
  );

  const whole: DateRange | null = view.end ? { start: view.start, end: view.end } : null;
  const days = whole ? countDays(whole) : null;

  const pickView = (day: Date) => {
    if (whole) {
      setView({ start: day, end: null });
      return;
    }
    const [start, end] = compareDay(day, view.start) < 0 ? [day, view.start] : [view.start, day];
    const next = { start, end };
    const nextCompare = defaultCompareOf(next, minDate);
    setView(next);
    setCompare(nextCompare);
    if (nextCompare) setCompareMonth(startOfMonth(nextCompare.end));
  };

  // A compare period fits when it is inside the data and ends before the view starts.
  const fits = (range: DateRange) =>
    !!whole &&
    (!minDate || compareDay(range.start, minDate) >= 0) &&
    compareDay(range.end, whole.start) < 0;

  const pickCompare = (day: Date) => {
    if (!days) return;
    const from = { start: day, end: addDays(day, days - 1) };
    const until = { start: addDays(day, -(days - 1)), end: day };
    const next = [from, until].find(fits);
    if (next) setCompare(next);
  };

  // A compare day can be picked when some range of the view's length holds it. The others with
  // data are Blocked (struck through): the view's days, the days after it, and days too close to
  // the first day for a whole range (the backend refuses those compare periods).
  const compareBlocked = (day: Date) =>
    !!whole &&
    !!days &&
    ![
      { start: day, end: addDays(day, days - 1) },
      { start: addDays(day, -(days - 1)), end: day },
    ].some(fits);

  const viewText = whole ? formatRange(whole) : '-';
  let compareText = '-';
  if (whole) compareText = compare ? formatRange(compare) : '비교 기간 없음';

  return (
    <div
      className={cn(
        'flex flex-col items-start gap-ak-16 rounded-lg border-(length:--ak-border-width-thin) border-ak-border-subtle bg-ak-bg-surface p-ak-20 shadow-ak-elevation-1',
        className,
      )}
    >
      <div className="flex items-start gap-ak-24">
        {/* TODO(F1): viz/seq/teal-1 (the view's band) is not a token yet: the Date Range
            Picker's bg/selected band stands in. */}
        <PeriodColumn name="조회 기간" swatch={PERIOD_SWATCH.view} range={viewText}>
          <CalendarMonth
            month={viewMonth}
            onMonthChange={setViewMonth}
            minDate={minDate}
            maxDate={maxDate}
            selectionOf={(day) => viewSelection(day, view)}
            anchor={view.start}
            today={today}
            onPick={pickView}
          />
        </PeriodColumn>
        <div aria-hidden className="w-px self-stretch bg-ak-border-subtle" />
        <PeriodColumn name="비교 기간" swatch={PERIOD_SWATCH.compare} range={compareText}>
          <CalendarMonth
            month={compareMonth}
            onMonthChange={setCompareMonth}
            minDate={minDate}
            maxDate={maxDate}
            // Until the view is whole there is no compare period to pick.
            isDateDisabled={() => !whole}
            isDateBlocked={compareBlocked}
            selectionOf={(day) => compareSelection(day, whole ? compare : null)}
            anchor={compare?.start}
            today={today}
            onPick={pickCompare}
          />
        </PeriodColumn>
      </div>

      <div aria-hidden className="h-px w-full bg-ak-border-subtle" />

      <div className="flex w-full items-center gap-ak-16">
        <p className="min-w-0 flex-1 text-ak-caption whitespace-pre-line text-ak-text-secondary">
          {`비교 기간은 조회 기간과 같은 일수이고 겹칠 수 없습니다 · 기본은 직전 ${days ?? countDays(defaultValue.view)}일\n메인 · 던전 · 몬스터 화면에 함께 적용합니다`}
        </p>
        <div className="flex shrink-0 items-center gap-ak-8">
          <Button variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button
            variant="primary"
            disabled={!whole}
            onClick={() => whole && onApply?.({ view: whole, compare })}
          >
            적용
          </Button>
        </div>
      </div>
    </div>
  );
}
