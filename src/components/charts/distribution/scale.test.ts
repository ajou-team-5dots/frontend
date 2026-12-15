import { describe, expect, it } from 'vitest';

import { formatFixed, niceMax, niceMaxIn, ticksTo } from './scale';

// #110 review: an axis written in the values' digits never needs a finer digit for its ticks.
const ticksIn = (value: number, decimals: number) =>
  ticksTo(niceMaxIn(value, decimals)).map((tick) => formatFixed(tick, decimals));

describe('niceMaxIn (값 자릿수로 쓰는 축의 최댓값)', () => {
  it('skips tops whose middle tick needs one more digit (0.15, 0.25 with 1 digit)', () => {
    // niceMax alone: 0.27 → 0.3 (0.15 in the middle), 0.46 → 0.5 (0.25).
    expect(niceMax(0.27)).toBe(0.3);
    expect(niceMax(0.46)).toBe(0.5);
    expect(ticksIn(0.27, 1)).toEqual(['0.0', '0.2', '0.4']);
    expect(ticksIn(0.46, 1)).toEqual(['0.0', '0.3', '0.6']);
  });

  it('skips 0.015 and 0.025 with 2 digits (deaths per 100)', () => {
    expect(niceMax(0.028)).toBe(0.03);
    expect(niceMax(0.045)).toBe(0.05);
    expect(ticksIn(0.028, 2)).toEqual(['0.00', '0.02', '0.04']);
    expect(ticksIn(0.045, 2)).toEqual(['0.00', '0.03', '0.06']);
  });

  it('keeps niceMax when its ticks are already exact (Figma 0 · 40 · 80, 0.00 · 0.30 · 0.60)', () => {
    expect(niceMaxIn(68.1, 1)).toBe(80);
    expect(niceMaxIn(0.51, 2)).toBe(0.6);
    expect(niceMaxIn(3.4, 1)).toBe(4);
  });
});

describe('niceMaxIn with nothing above 0 (#110 review)', () => {
  it('is 1 for values with digits (0.00 · 0.50 · 1.00), niceMax 2 for whole values', () => {
    expect(ticksIn(0, 2)).toEqual(['0.00', '0.50', '1.00']);
    expect(niceMaxIn(0, 0)).toBe(2);
  });
});
