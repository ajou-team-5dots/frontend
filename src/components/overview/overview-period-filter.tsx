'use client';

import { useOptimistic } from 'react';

import { PeriodCalendarButton } from '@/components/filters/calendar-button';
import {
  defaultCompareOf,
  type PeriodPair,
  sameRange,
} from '@/components/filters/period-pair-picker';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';

import { fromIsoDate, setPeriod, toDateRange } from './period-url';

/** A run of days as the page read it from the URL (period.ts), YYYY-MM-DD. */
interface IsoPeriod {
  from: string;
  to: string;
}

interface PeriodFilterProps {
  /** The view period the page is showing (already fitted to the data). */
  view: IsoPeriod;
  /** The compare period the page is showing (picked or default); null = none. */
  compare: IsoPeriod | null;
  /** First and last day with data (/catalog). */
  minDate: string;
  maxDate: string;
}

const COMPARE_KEYS = { to: 'compareTo', days: 'compareDays' } as const;

/**
 * The page's two periods: the Calendar Button Scope=조회·비교 기간 whose Period Pair Picker writes
 * `to`/`days` and `compareTo`/`compareDays` in the page URL. A compare period equal to the default
 * (the same days right before the view) or none is left out of the URL, so the URL keeps only a
 * picked one; the page reads the URL again (period.ts) and every card asks for the new periods.
 * Every screen link carries them on (screen-links.ts).
 */
export function PeriodFilter({ view, compare, minDate, maxDate }: PeriodFilterProps) {
  const [pending, update] = useSearchParamUpdate();
  const min = fromIsoDate(minDate);
  // The picker reopens on what was applied, before the page answers.
  const [shown, setShown] = useOptimistic<PeriodPair>({
    view: toDateRange(view.from, view.to),
    compare: compare ? toDateRange(compare.from, compare.to) : null,
  });

  const apply = (pair: PeriodPair) => {
    const picked = sameRange(pair.compare, defaultCompareOf(pair.view, min)) ? null : pair.compare;
    update(
      (params) => {
        setPeriod(params, { to: 'to', days: 'days' }, pair.view);
        setPeriod(params, COMPARE_KEYS, picked);
      },
      () => setShown(pair),
    );
  };

  return (
    <div aria-busy={pending || undefined} className="flex">
      <PeriodCalendarButton
        value={shown}
        onValueChange={apply}
        minDate={min}
        maxDate={fromIsoDate(maxDate)}
        today={fromIsoDate(maxDate)}
      />
    </div>
  );
}

/**
 * 메인 Page Header Filters (Figma 328:1263): the label "조회 기간/비교 기간" (AK/Label/XS-Strong
 * text/secondary), 8, the Calendar Button, centered in a 54 high frame (no Figma variable for 54:
 * Tailwind scale).
 */
export function OverviewPeriodFilter(props: PeriodFilterProps) {
  return (
    <div className="flex h-13.5 items-center gap-ak-8">
      <span className="text-ak-label-xs-strong whitespace-nowrap text-ak-text-secondary">
        조회 기간/비교 기간
      </span>
      <PeriodFilter {...props} />
    </div>
  );
}
