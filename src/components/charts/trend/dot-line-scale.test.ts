import { describe, expect, it } from 'vitest';

import { rateScale } from './dot-line-scale';

describe('rateScale', () => {
  it('keeps the Figma 5% step for usual rates', () => {
    // Figma 326:1120 example: highest 19.2% → 0–25% by 5.
    expect(rateScale(19.2)).toEqual({ top: 25, ticks: [0, 5, 10, 15, 20, 25], capped: false });
    expect(rateScale(0)).toEqual({ top: 5, ticks: [0, 5], capped: false });
    expect(rateScale(27.5).ticks).toEqual([0, 5, 10, 15, 20, 25, 30]);
  });

  it('widens the step so the axis keeps six intervals or fewer', () => {
    expect(rateScale(28).ticks).toEqual([0, 10, 20, 30, 40]);
    expect(rateScale(60).ticks).toEqual([0, 20, 40, 60, 80]);
    [0, 12, 33, 47, 58, 71, 88, 99.9, 100].forEach((max) => {
      expect(rateScale(max).ticks.length - 1).toBeLessThanOrEqual(6);
    });
  });

  it('stops at 100% and says so', () => {
    // 네더 4단계 2/2런.
    expect(rateScale(100)).toEqual({ top: 100, ticks: [0, 20, 40, 60, 80, 100], capped: true });
    expect(rateScale(95).top).toBe(100);
    expect(rateScale(95).capped).toBe(true);
    expect(rateScale(80).capped).toBe(false);
  });
});
