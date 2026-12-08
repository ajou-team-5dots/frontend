// Date helpers for the period filters. Dates are local calendar days (time is ignored).

export interface DateRange {
  /** First day, inclusive. */
  start: Date;
  /** Last day, inclusive. */
  end: Date;
}

/** Comparison unit of the page. Weekly selects a whole week (Sunday–Saturday) per click. */
export type PeriodUnit = 'day' | 'week';

const pad2 = (n: number) => String(n).padStart(2, '0');

export const toDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const addMonths = (date: Date, months: number) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1);

export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

/** Sunday of the week that contains the date. */
export const startOfWeek = (date: Date) => addDays(date, -date.getDay());

/** Negative when a is before b, 0 on the same day, positive after. Time is ignored. */
export const compareDay = (a: Date, b: Date) => toDay(a).getTime() - toDay(b).getTime();

export const isSameDay = (a: Date, b: Date) => compareDay(a, b) === 0;

export const isSameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** Number of days in the range, both ends included. */
export const countDays = ({ start, end }: DateRange) =>
  Math.round((toDay(end).getTime() - toDay(start).getTime()) / 86_400_000) + 1;

/** "11.10" */
export const formatMonthDay = (date: Date) =>
  `${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;

/** Figma Range text: "11.10 – 11.16 · 7일" (en dash, middle dot). One day: "11.10 · 1일". */
export const formatRange = (range: DateRange) => {
  const days = countDays(range);
  const span =
    days === 1
      ? formatMonthDay(range.start)
      : `${formatMonthDay(range.start)} – ${formatMonthDay(range.end)}`;
  return `${span} · ${days}일`;
};

/** "2026년 11월" */
export const formatMonthTitle = (date: Date) => `${date.getFullYear()}년 ${date.getMonth() + 1}월`;

/** "2026년 11월 10일", the accessible name of a day button. */
export const formatFullDate = (date: Date) => `${formatMonthTitle(date)} ${date.getDate()}일`;

/** Weeks (Sunday first) that cover the month: 4 to 6 rows of 7 days, with outside days. */
export const monthWeeks = (month: Date): Date[][] => {
  const first = startOfMonth(month);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const weeks: Date[][] = [];
  for (let day = startOfWeek(first); compareDay(day, last) <= 0; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  return weeks;
};

/** Moves the range by its own length (Period Stepper previous/next). */
export const shiftRange = (range: DateRange, direction: -1 | 1): DateRange => {
  const days = countDays(range) * direction;
  return { start: addDays(range.start, days), end: addDays(range.end, days) };
};
