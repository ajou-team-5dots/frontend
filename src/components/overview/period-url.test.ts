import { describe, expect, it } from 'vitest';

import { fromIsoDate, setPeriod, toDateRange, toIsoDate } from './period-url';

describe('ISO dates', () => {
  it('reads and writes a local calendar day', () => {
    expect(toIsoDate(fromIsoDate('2026-11-02'))).toBe('2026-11-02');
    expect(fromIsoDate('2026-11-02').getDate()).toBe(2);
  });
});

describe('setPeriod', () => {
  it('writes to/days, or compareTo/compareDays, from a range', () => {
    const params = new URLSearchParams('stage=3');
    setPeriod(params, { to: 'to', days: 'days' }, toDateRange('2026-11-23', '2026-11-29'));
    setPeriod(
      params,
      { to: 'compareTo', days: 'compareDays' },
      toDateRange('2026-11-02', '2026-11-08'),
    );
    expect(params.toString()).toBe(
      'stage=3&to=2026-11-29&days=7&compareTo=2026-11-08&compareDays=7',
    );
  });

  it('removes them for no range (the default compare period)', () => {
    const params = new URLSearchParams('to=2026-11-29&days=7&compareTo=2026-11-08&compareDays=7');
    setPeriod(params, { to: 'compareTo', days: 'compareDays' }, null);
    expect(params.toString()).toBe('to=2026-11-29&days=7');
  });
});
