import { describe, expect, it } from 'vitest';

import { shiftRange } from '@/components/filters/date-range';

import { fitRange, toDateRange, toIsoDate } from './period-url';

const MIN = '2026-10-12';
const MAX = '2026-11-29';

const iso = (range: { start: Date; end: Date }) => [toIsoDate(range.start), toIsoDate(range.end)];

describe('fitRange', () => {
  it('keeps a range inside the data', () => {
    expect(iso(fitRange(toDateRange('2026-11-16', '2026-11-29'), MIN, MAX))).toEqual([
      '2026-11-16',
      '2026-11-29',
    ]);
  });

  it('moves five "이전" steps of 7 days from the latest week, one after another', () => {
    let range = toDateRange('2026-11-23', '2026-11-29');
    Array.from({ length: 5 }).forEach(() => {
      range = fitRange(shiftRange(range, -1), MIN, MAX);
    });
    expect(iso(range)).toEqual(['2026-10-19', '2026-10-25']);
  });

  it('steps 14 days back, forward and back from 11.16–11.29 to 11.02–11.15', () => {
    let range = toDateRange('2026-11-16', '2026-11-29');
    range = fitRange(shiftRange(range, -1), MIN, MAX);
    range = fitRange(shiftRange(range, 1), MIN, MAX);
    range = fitRange(shiftRange(range, -1), MIN, MAX);
    expect(iso(range)).toEqual(['2026-11-02', '2026-11-15']);
  });

  it('stops at the data the way the page reads the URL', () => {
    // Past the last day: the last 7 days.
    expect(iso(fitRange(toDateRange('2026-11-30', '2026-12-06'), MIN, MAX))).toEqual([
      '2026-11-23',
      '2026-11-29',
    ]);
    // Before the first day: the end moves to the first day, the start is cut there.
    expect(iso(fitRange(toDateRange('2026-10-05', '2026-10-11'), MIN, MAX))).toEqual([
      '2026-10-12',
      '2026-10-12',
    ]);
    // Over the first day: cut there.
    expect(iso(fitRange(toDateRange('2026-10-09', '2026-10-15'), MIN, MAX))).toEqual([
      '2026-10-12',
      '2026-10-15',
    ]);
  });
});
