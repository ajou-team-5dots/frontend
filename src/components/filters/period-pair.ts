// The rules of the two periods for the Period Pair Picker and the page's period filter: the same
// rules period.ts reads the URL with and the backend checks (it answers 400 otherwise). Plain
// module, so unit tests read it without React.

import { addDays, compareDay, countDays, type DateRange, isSameDay } from './date-range';

/** The view period (A) and the compare period (B, null = nothing before A to compare with). */
export interface PeriodPair {
  view: DateRange;
  compare: DateRange | null;
}

/**
 * The compare period the picker (and the page, period.ts) falls back to: the same number of days
 * right before the view. null when they do not all have data (never cut shorter than the view).
 */
export function defaultCompareOf(view: DateRange, minDate?: Date): DateRange | null {
  const end = addDays(view.start, -1);
  const start = addDays(end, -(countDays(view) - 1));
  return minDate && compareDay(start, minDate) < 0 ? null : { start, end };
}

/**
 * B follows the rules for this A (period.ts pickedCompare, the backend): the same number of days,
 * from the first day with data on, inside the data at its end (nothing in the future), and over
 * before A starts (so the two never overlap).
 */
export function compareFits(
  compare: DateRange,
  view: DateRange,
  minDate?: Date,
  maxDate?: Date,
): boolean {
  return (
    countDays(compare) === countDays(view) &&
    (!minDate || compareDay(compare.start, minDate) >= 0) &&
    (!maxDate || compareDay(compare.end, maxDate) <= 0) &&
    compareDay(compare.end, view.start) < 0
  );
}

/**
 * B after A changed: kept while it still follows the rules for the new A, else the same days right
 * before the new A (or none).
 */
export function compareAfterView(
  compare: DateRange | null,
  view: DateRange,
  minDate?: Date,
  maxDate?: Date,
): DateRange | null {
  if (compare && compareFits(compare, view, minDate, maxDate)) return compare;
  return defaultCompareOf(view, minDate);
}

/** Same first and last day (or both null). */
export const sameRange = (a: DateRange | null, b: DateRange | null) =>
  a === b || (!!a && !!b && isSameDay(a.start, b.start) && isSameDay(a.end, b.end));
