import { describe, expect, it } from 'vitest';

import { toDateRange } from '@/components/overview/period-url';

import { compareAfterView, compareFits, defaultCompareOf, sameRange } from './period-pair';

const MIN = new Date(2026, 9, 12);
const MAX = new Date(2026, 10, 29);
const range = (from: string, to: string) => toDateRange(from, to);
const view = range('2026-11-23', '2026-11-29');

describe('defaultCompareOf', () => {
  it('is the same number of days right before the view', () => {
    expect(defaultCompareOf(view, MIN)).toEqual(range('2026-11-16', '2026-11-22'));
  });

  it('is null when those days do not all have data (never cut)', () => {
    expect(defaultCompareOf(range('2026-10-15', '2026-10-21'), MIN)).toBeNull();
    expect(defaultCompareOf(range('2026-10-19', '2026-10-25'), MIN)).toEqual(
      range('2026-10-12', '2026-10-18'),
    );
  });
});

describe('compareFits (period.ts pickedCompare, the backend 400 rules)', () => {
  it('takes the same days, inside the data, ending before the view', () => {
    expect(compareFits(range('2026-11-02', '2026-11-08'), view, MIN, MAX)).toBe(true);
    expect(compareFits(range('2026-11-16', '2026-11-22'), view, MIN, MAX)).toBe(true);
  });

  it('refuses another length, a start before the data, an overlap or a later period', () => {
    expect(compareFits(range('2026-11-02', '2026-11-04'), view, MIN, MAX)).toBe(false);
    expect(compareFits(range('2026-10-08', '2026-10-14'), view, MIN, MAX)).toBe(false);
    expect(compareFits(range('2026-11-17', '2026-11-23'), view, MIN, MAX)).toBe(false);
    const earlier = range('2026-11-09', '2026-11-15');
    expect(compareFits(range('2026-11-16', '2026-11-22'), earlier, MIN, MAX)).toBe(false);
    expect(compareFits(range('2026-11-30', '2026-12-06'), view, MIN, MAX)).toBe(false);
  });
});

describe('compareAfterView', () => {
  const picked = range('2026-11-02', '2026-11-08');

  it('keeps a picked B that still fits the new A', () => {
    expect(compareAfterView(picked, range('2026-11-22', '2026-11-28'), MIN, MAX)).toBe(picked);
  });

  it('goes back to the days right before A when B breaks a rule, or to none', () => {
    expect(compareAfterView(picked, range('2026-11-05', '2026-11-11'), MIN, MAX)).toEqual(
      range('2026-10-29', '2026-11-04'),
    );
    expect(compareAfterView(picked, range('2026-11-16', '2026-11-29'), MIN, MAX)).toEqual(
      range('2026-11-02', '2026-11-15'),
    );
    expect(compareAfterView(picked, range('2026-10-12', '2026-10-18'), MIN, MAX)).toBeNull();
    expect(compareAfterView(null, view, MIN, MAX)).toEqual(range('2026-11-16', '2026-11-22'));
  });
});

describe('sameRange', () => {
  it('compares the days, not the objects', () => {
    expect(sameRange(range('2026-11-02', '2026-11-08'), range('2026-11-02', '2026-11-08'))).toBe(
      true,
    );
    expect(sameRange(range('2026-11-02', '2026-11-08'), null)).toBe(false);
    expect(sameRange(null, null)).toBe(true);
  });
});
