import 'server-only';

import { z } from 'zod';

import type { CatalogDates } from '@/types/screen-api';

// The view (A) and compare (B) periods live in the page URL (to, days, compareTo, compareDays) so a
// view can be shared, and every screen link carries them (screen-links.ts). A shared URL can hold anything, so it is parsed here and fitted into the
// catalog's date range before any card is called (SCREEN_API_GUIDE.md 5장 「경계 경우」).

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_COUNT = /^\d{1,3}$/;
const DATA_VERSION = /^[0-9a-f]{12}$/;
const MAX_DAYS = 400;

/** Days in a view when the URL gives `to` but no valid `days` (the analysis dashboard's default). */
export const DEFAULT_DAYS = 7;

/**
 * The two periods when the URL has no period value at all (none of to, days, compareTo,
 * compareDays): 발표용 결정(12/15), 11/17 패치 전후. A = 11/18 – 11/29 and B = 11/05 – 11/16, 12
 * days each, with the patch day 11/17 between them (Notion 「데이터 분석 파트」 11/17 패치 전후).
 * Both follow the usual rules: A is moved to the data's edge, and a B that breaks a rule for it
 * goes back to the days right before A (or none).
 */
export const DEFAULT_VIEW = { to: '2026-11-29', days: 12 } as const;
export const DEFAULT_COMPARE = { to: '2026-11-16', days: 12 } as const;

const PERIOD_KEYS = ['to', 'days', 'compareTo', 'compareDays'] as const;

const isoDate = z.string().regex(ISO_DATE);
/** Same rule as the backend: digits only (no "0x10", "1e2", spaces), then 1–400. */
const dayCount = z
  .string()
  .regex(DAY_COUNT)
  .transform(Number)
  .pipe(z.number().int().min(1).max(MAX_DAYS));

/** Query of every period card: GET /overview (and the other card paths later). */
export const periodQuerySchema = z.object({
  to: isoDate,
  days: z.number().int().min(1).max(MAX_DAYS),
  v: z.string().regex(DATA_VERSION).optional(),
});

/** GET /overview/difficulty: compareTo and compareDays come together or not at all. */
export const difficultyQuerySchema = periodQuerySchema
  .extend({
    compareTo: isoDate.optional(),
    compareDays: z.number().int().min(1).max(MAX_DAYS).optional(),
  })
  .refine((query) => (query.compareTo === undefined) === (query.compareDays === undefined), {
    path: ['compareTo'],
  });

export type PeriodQuery = z.infer<typeof periodQuerySchema>;
export type DifficultyQuery = z.infer<typeof difficultyQuerySchema>;

/** A run of days, both ends included. Dates are YYYY-MM-DD. */
export interface DayRange {
  from: string;
  to: string;
  days: number;
}

export interface OverviewPeriodState {
  view: DayRange;
  /**
   * The compare period picked in the URL, or null for the default. Only this goes to
   * /overview/difficulty (null = the backend's own default, the days right before the view).
   */
  compare: DayRange | null;
  /**
   * The compare period the screens show (Period Legend, the picker): the picked one, or the
   * default. null when the view's number of days before it do not all have data ("비교 기간
   * 없음"; the backend answers `compare: null` then).
   */
  compareShown: DayRange | null;
}

export type SearchParamValue = string | string[] | undefined;

const firstValue = (value: SearchParamValue) => (Array.isArray(value) ? value[0] : value);

const parseWith = <T>(schema: z.ZodType<T>, value: SearchParamValue): T | undefined => {
  const parsed = schema.safeParse(firstValue(value));
  return parsed.success ? parsed.data : undefined;
};

/** The date moved into the data range: before the first day → first day, after the last → last. */
function clampDate(date: string | undefined, dates: CatalogDates, fallback: string): string {
  if (date === undefined) return fallback;
  if (date < dates.from) return dates.from;
  if (date > dates.to) return dates.to;
  // A well-formed date inside the range is in the list (the list has no gaps); a malformed one
  // such as 2026-02-31 is not.
  return dates.list.includes(date) ? date : fallback;
}

/** The range ending on `to`, cut at the first day with data (as the backend cuts it). */
function rangeEndingOn(to: string, days: number, dates: CatalogDates): DayRange {
  const end = dates.list.indexOf(to);
  const start = Math.max(0, end - days + 1);
  return { from: dates.list[start], to, days: end - start + 1 };
}

/**
 * The default compare period: the same number of days right before the view. null when those days
 * do not all have data (the backend rule: a compare period is never cut shorter than the view).
 */
export function defaultCompare(view: DayRange, dates: CatalogDates): DayRange | null {
  const start = dates.list.indexOf(view.from);
  if (start - view.days < 0) return null;
  return rangeEndingOn(dates.list[start - 1], view.days, dates);
}

/**
 * The compare period from the URL, or null (the default). Kept only when the backend would accept
 * it (it answers 400 otherwise): compareTo and compareDays both there, compareTo a day with data
 * (so nothing in the future), compareDays the view's days, the start not before the first day with
 * data, and the end before the view's first day (the two never overlap). It is not moved into the data like the view: a compareTo
 * past the data would otherwise land on the last day and compare the view with itself. A rule
 * broken by a new view (a longer view, a view moved back over it) falls back to the default, the
 * same days right before the new view.
 */
function pickedCompare(
  params: Readonly<Record<string, SearchParamValue>>,
  dates: CatalogDates,
  view: DayRange,
): DayRange | null {
  const compareTo = parseWith(isoDate, params.compareTo);
  const compareDays = parseWith(dayCount, params.compareDays);
  if (compareTo === undefined || compareDays === undefined) return null;
  if (!dates.list.includes(compareTo) || compareDays !== view.days) return null;
  const compare = rangeEndingOn(compareTo, compareDays, dates);
  if (compare.days !== view.days) return null;
  return compare.to < view.from ? compare : null;
}

/**
 * Reads the two periods from the page searchParams; 메인, 던전 and 몬스터 all use it, so every
 * screen shows the same periods for the same URL. A URL with no period value at all opens on
 * DEFAULT_VIEW and DEFAULT_COMPARE; that B is then `compare` (a picked one), so every card asks
 * the backend for it (the backend's own default is the days right before A). Otherwise missing or
 * malformed view values fall back to the last `DEFAULT_DAYS` days; dates outside the data are
 * moved to its edge, and a range that starts before the first day is cut there. The compare
 * period follows pickedCompare's rules, or is the default (the days right before the view).
 */
export function resolveOverviewPeriod(
  params: Readonly<Record<string, SearchParamValue>>,
  dates: CatalogDates,
): OverviewPeriodState {
  // No period value (an empty one counts as none): the demo pair.
  if (PERIOD_KEYS.every((key) => (firstValue(params[key]) ?? '') === '')) {
    return resolveOverviewPeriod(
      {
        to: DEFAULT_VIEW.to,
        days: String(DEFAULT_VIEW.days),
        compareTo: DEFAULT_COMPARE.to,
        compareDays: String(DEFAULT_COMPARE.days),
      },
      dates,
    );
  }
  const to = clampDate(parseWith(isoDate, params.to), dates, dates.to);
  const days = parseWith(dayCount, params.days) ?? DEFAULT_DAYS;
  const view = rangeEndingOn(to, days, dates);
  const compare = pickedCompare(params, dates, view);
  return { view, compare, compareShown: compare ?? defaultCompare(view, dates) };
}
