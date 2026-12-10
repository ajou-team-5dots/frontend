// Period values in the page URL (to, days, compareTo, compareDays) ↔ the period filters' local
// Date ranges. Plain module: used by the client filters; no server code here.

import { countDays, type DateRange } from '@/components/filters/date-range';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** "2026-11-23" → local Date of that calendar day. */
export function fromIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Local Date → "2026-11-23". */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toDateRange(from: string, to: string): DateRange {
  return { start: fromIsoDate(from), end: fromIsoDate(to) };
}

interface PeriodKeys {
  to: 'to' | 'compareTo';
  days: 'days' | 'compareDays';
}

/** Sets `to`/`days` (or `compareTo`/`compareDays`) in params from a range, or removes them. */
export function setPeriod(params: URLSearchParams, keys: PeriodKeys, range: DateRange | null) {
  if (range) {
    params.set(keys.to, toIsoDate(range.end));
    params.set(keys.days, String(countDays(range)));
  } else {
    params.delete(keys.to);
    params.delete(keys.days);
  }
}

/** The URL with `to`/`days` (or `compareTo`/`compareDays`) set from a range, or removed. */
export function withPeriod(search: string, keys: PeriodKeys, range: DateRange | null): string {
  const params = new URLSearchParams(search);
  setPeriod(params, keys, range);
  const query = params.toString();
  return query ? `?${query}` : '?';
}

/**
 * A range moved into the data the way the page reads the URL (period.ts): the end clamped to the
 * first or last day with data, the start cut at the first day. So a step past either end shows
 * what the page will show, and the stepper's boundary stops further steps.
 */
export function fitRange(range: DateRange, min: string, max: string): DateRange {
  const days = countDays(range);
  const endIso = toIsoDate(range.end);
  let { end } = range;
  if (endIso < min) end = fromIsoDate(min);
  if (endIso > max) end = fromIsoDate(max);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1));
  return { start: toIsoDate(start) < min ? fromIsoDate(min) : start, end };
}
