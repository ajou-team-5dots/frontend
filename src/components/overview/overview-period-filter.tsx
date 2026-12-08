'use client';

import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { type PeriodBoundary, PeriodStepper } from '@/components/filters/period-stepper';

import { fromIsoDate, toDateRange, withPeriod } from './period-url';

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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const atStart = from <= minDate;
  const atEnd = to >= maxDate;
  let boundary: PeriodBoundary = 'none';
  if (atStart && atEnd) boundary = 'both';
  else if (atEnd) boundary = 'end';
  else if (atStart) boundary = 'start';

  return (
    <div aria-busy={pending || undefined}>
      <PeriodStepper
        label="조회 기간"
        value={toDateRange(from, to)}
        boundary={boundary}
        minDate={fromIsoDate(minDate)}
        maxDate={fromIsoDate(maxDate)}
        today={fromIsoDate(maxDate)}
        helper={HELPER}
        onValueChange={(range) => {
          const search = withPeriod(searchParams.toString(), { to: 'to', days: 'days' }, range);
          startTransition(() => router.replace(`${pathname}${search}`, { scroll: false }));
        }}
      />
    </div>
  );
}
