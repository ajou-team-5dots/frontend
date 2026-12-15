import { describe, expect, it } from 'vitest';

import { scaleSwatchWidth } from './radial-heatmap';

// #89: the 3×2 maps' scale keeps Figma's 35 swatches where its column has room (1920: 305).

describe('scaleSwatchWidth', () => {
  it('keeps 35 in the 1920 column (305) with "−1,270" and "+1,270" at the ends', () => {
    expect(scaleSwatchWidth(305, 7, 86)).toBe(35);
  });

  it('shrinks so seven swatches and half of each end label fit a 1536 column (252)', () => {
    const swatch = scaleSwatchWidth(252, 7, 86);
    expect(swatch).toBeLessThan(35);
    expect(7 * (swatch + 1) - 1 + 86 / 2).toBeCloseTo(252, 6);
  });

  it('draws 35 before measuring and never under 12', () => {
    expect(scaleSwatchWidth(0, 7, 86)).toBe(35);
    expect(scaleSwatchWidth(60, 7, 86)).toBe(12);
  });
});
