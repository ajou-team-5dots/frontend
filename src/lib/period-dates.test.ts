import { describe, expect, it } from 'vitest';

import { dotDate, dotSpan } from './period-dates';

describe('period dates', () => {
  it('writes a date and a span with dots', () => {
    expect(dotDate('2026-11-23')).toBe('11.23');
    expect(dotSpan({ from: '2026-11-23', to: '2026-11-29' })).toBe('11.23 – 11.29');
    expect(dotSpan({ from: '2026-11-29', to: '2026-11-29' })).toBe('11.29');
  });
});
