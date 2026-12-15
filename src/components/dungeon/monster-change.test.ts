import { describe, expect, it } from 'vitest';

import { change, fixed } from './monster-change';

describe('change', () => {
  it('signs the change with + and a real minus in the column digits', () => {
    expect(change(1)(110.4286, 85.8)).toEqual({
      text: '+24.6',
      tone: 'increase',
      lowSample: false,
    });
    expect(change(2)(0, 0.22)).toEqual({ text: '−0.22', tone: 'decrease', lowSample: false });
    expect(change(0)(245, 214)).toEqual({ text: '+31', tone: 'increase', lowSample: false });
  });

  it('reads 0 without a sign, a change that rounds to −0 included', () => {
    expect(change(1)(1.3, 1.3)).toEqual({ text: '0.0', tone: 'none', lowSample: false });
    // −0.003 → "−0.00" before the fix: it rounds to 0, so no sign and no color.
    expect(change(2)(0.001, 0.004)).toEqual({ text: '0.00', tone: 'none', lowSample: false });
    expect(change(0)(10.4, 10.2)).toEqual({ text: '0', tone: 'none', lowSample: false });
  });

  it('rounds the change itself, not the two shown values', () => {
    // Shown 1.3 − 1.2 = 0.1, but the change is 1.34 − 1.15 = 0.19 → +0.2 (the footnote's 1 off).
    expect([fixed(1)(1.34), fixed(1)(1.15), change(1)(1.34, 1.15).text]).toEqual([
      '1.3',
      '1.2',
      '+0.2',
    ]);
  });

  it('reads "–" when either side is missing and keeps B\'s low sample', () => {
    expect(change(1)(null, 3)).toEqual({ text: '–', tone: 'none', lowSample: false });
    expect(change(1)(3, null, true)).toEqual({ text: '–', tone: 'none', lowSample: true });
    expect(change(1)(74.4, 0, true)).toEqual({ text: '+74.4', tone: 'increase', lowSample: true });
  });
});
