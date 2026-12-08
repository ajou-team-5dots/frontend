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

/** The URL with `to`/`days` (or `compareTo`/`compareDays`) set from a range, or removed. */
export function withPeriod(
  search: string,
  keys: { to: 'to' | 'compareTo'; days: 'days' | 'compareDays' },
  range: DateRange | null,
): string {
  const params = new URLSearchParams(search);
  if (range) {
    params.set(keys.to, toIsoDate(range.end));
    params.set(keys.days, String(countDays(range)));
  } else {
    params.delete(keys.to);
    params.delete(keys.days);
  }
  const query = params.toString();
  return query ? `?${query}` : '?';
}
