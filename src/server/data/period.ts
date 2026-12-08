import 'server-only';

import { z } from 'zod';

import type { CatalogDates } from '@/types/screen-api';

// Period state of the overview lives in the page URL (to, days, compareTo, compareDays) so a
// view can be shared. A shared URL can hold anything, so it is parsed here and fitted into the
// catalog's date range before any card is called (SCREEN_API_GUIDE.md 5장 「경계 경우」).

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_COUNT = /^\d{1,3}$/;
const DATA_VERSION = /^[0-9a-f]{12}$/;
const MAX_DAYS = 400;

/** Days in a new view when the URL has none (the analysis dashboard's default). */
export const DEFAULT_DAYS = 7;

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
  /** null = the default compare period (the same length right before the view). */
  compare: DayRange | null;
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
 * The compare period from the URL, or null (the default: the days right before the view). Unlike
 * the view it is not moved into the data: a compareTo that is not a day with data (2026-11-00,
 * outside the range) would otherwise land on the last day, compare the view with itself and turn
 * every cell into 0.0%. A range that overlaps the view is dropped for the same reason (the picker
 * blocks those days too).
 */
function pickedCompare(
  params: Readonly<Record<string, SearchParamValue>>,
  dates: CatalogDates,
  view: DayRange,
): DayRange | null {
  const compareTo = parseWith(isoDate, params.compareTo);
  const compareDays = parseWith(dayCount, params.compareDays);
  if (compareTo === undefined || compareDays === undefined) return null;
  if (!dates.list.includes(compareTo)) return null;
  const compare = rangeEndingOn(compareTo, compareDays, dates);
  const overlaps = compare.from <= view.to && view.from <= compare.to;
  return overlaps ? null : compare;
}

/**
 * Reads the overview period from the page searchParams. Missing or malformed values fall back
 * to the last `DEFAULT_DAYS` days; dates outside the data are moved to its edge, and a range that
 * starts before the first day is cut there. The compare period is kept only when both
 * compareTo and compareDays are valid, compareTo is a day with data and the range does not
 * overlap the view.
 */
export function resolveOverviewPeriod(
  params: Readonly<Record<string, SearchParamValue>>,
  dates: CatalogDates,
): OverviewPeriodState {
  const to = clampDate(parseWith(isoDate, params.to), dates, dates.to);
  const days = parseWith(dayCount, params.days) ?? DEFAULT_DAYS;
  const view = rangeEndingOn(to, days, dates);
  return { view, compare: pickedCompare(params, dates, view) };
}
