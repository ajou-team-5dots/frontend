import { describe, expect, it } from 'vitest';

import { compareLabelStep } from './chart-scale';

describe('compareLabelStep', () => {
  it('labels every day up to 7, every 2nd up to 14, every 3rd past that', () => {
    expect([1, 7, 8, 14, 15, 28, 90].map((days) => compareLabelStep(days))).toEqual([
      1, 1, 2, 2, 3, 3, 3,
    ]);
  });

  it('widens the step when the labels would touch', () => {
    // 40 px a label: 16 px a day takes every 3rd, 11 px every 4th.
    expect(compareLabelStep(28, 40, 16)).toBe(3);
    expect(compareLabelStep(28, 40, 11)).toBe(4);
    // Never denser than the day rule, even with room to spare.
    expect(compareLabelStep(14, 40, 100)).toBe(2);
    // Not measured yet: the day rule.
    expect(compareLabelStep(28, 40, 0)).toBe(3);
  });
});
