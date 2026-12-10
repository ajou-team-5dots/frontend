'use client';

import { useOptimistic } from 'react';

import { type PeriodBoundary, PeriodStepper } from '@/components/filters/period-stepper';
import { useSearchParamUpdate } from '@/hooks/use-search-param-update';

import { fitRange, fromIsoDate, setPeriod, toDateRange, toIsoDate } from './period-url';

/** Figma header picker helper: the period applies to every screen. */
const HELPER = '메인 · 던전 · 몬스터 화면 모두 이 기간으로 집계합니다';

interface OverviewPeriodFilterProps {
  /** The view period the page is showing (already fitted to the data), YYYY-MM-DD. */
  from: string;
  to: string;
  /** First and last day with data (/catalog). */
  minDate: string;
  maxDate: string;
}

/**
 * Page Header 조회 기간: Period Stepper whose previous/next and picker change `to`/`days` in the
 * page URL. The page reads the URL again and every card asks for the new period. The compare
 * period (if any) stays in the URL.
 */
export function OverviewPeriodFilter({ from, to, minDate, maxDate }: OverviewPeriodFilterProps) {
  const [pending, update] = useSearchParamUpdate();
  // The period shows the step at once, so quick clicks move from it (five "이전" = five steps)
  // and the boundary stops at the first or last day before the page answers.
  const [shown, setShown] = useOptimistic({ from, to });

  const atStart = shown.from <= minDate;
  const atEnd = shown.to >= maxDate;
  let boundary: PeriodBoundary = 'none';
  if (atStart && atEnd) boundary = 'both';
  else if (atEnd) boundary = 'end';
  else if (atStart) boundary = 'start';

  return (
    <div aria-busy={pending || undefined}>
      <PeriodStepper
        label="조회 기간"
        value={toDateRange(shown.from, shown.to)}
        boundary={boundary}
        minDate={fromIsoDate(minDate)}
        maxDate={fromIsoDate(maxDate)}
        today={fromIsoDate(maxDate)}
        helper={HELPER}
        onValueChange={(picked) => {
          const range = fitRange(picked, minDate, maxDate);
          update(
            (params) => setPeriod(params, { to: 'to', days: 'days' }, range),
            () => setShown({ from: toIsoDate(range.start), to: toIsoDate(range.end) }),
          );
        }}
      />
    </div>
  );
}
