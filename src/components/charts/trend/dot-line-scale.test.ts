import { describe, expect, it } from 'vitest';

import { rateScale, tickDecimals } from './dot-line-scale';

describe('rateScale (hub dungeon.js deathLine + ui.js nice)', () => {
  it('rounds max × 1.15 up to a nice top with about four intervals', () => {
    // 14.3% → 16.4 → step 5 → 0·5·10·15·20.
    expect(rateScale(14.3)).toMatchObject({ top: 20, step: 5, ticks: [0, 5, 10, 15, 20] });
    // Figma 326:1120 example (highest 19.2%) → 22.1 → step 10 → 0·10·20·30.
    expect(rateScale(19.2)).toMatchObject({ top: 30, step: 10, ticks: [0, 10, 20, 30] });
    expect(rateScale(8)).toMatchObject({ top: 10, step: 2.5, ticks: [0, 2.5, 5, 7.5, 10] });
  });

  it('never goes below 5% or above 100%', () => {
    expect(rateScale(0)).toMatchObject({ top: 6, ticks: [0, 2, 4, 6], capped: false });
    // 네더 4단계 2/2런: 0·25·50·75·100.
    expect(rateScale(100)).toEqual({
      top: 100,
      step: 25,
      ticks: [0, 25, 50, 75, 100],
      capped: true,
    });
    expect(rateScale(90).capped).toBe(true);
    expect(rateScale(80).capped).toBe(false);
  });
});

describe('tickDecimals (hub ui.js tickFmt)', () => {
  it('follows the step', () => {
    expect(tickDecimals(25)).toBe(0);
    expect(tickDecimals(2.5)).toBe(1);
    expect(tickDecimals(0.25)).toBe(2);
  });
});
