'use client';

import { useSearchParams } from 'next/navigation';

import { periodParams, type PeriodParams } from '@/lib/screen-links';

/**
 * The two periods (`to`, `days`, `compareTo`, `compareDays`) of the current URL, for links that
 * keep them. Reads the search
 * params, so render the component inside a Suspense boundary (and not in a fallback).
 */
export function usePeriodParams(): PeriodParams {
  return periodParams(useSearchParams());
}
