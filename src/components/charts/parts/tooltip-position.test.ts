import { describe, expect, it } from 'vitest';

import { TOOLTIP_CURSOR_GAP, placeTooltipBox } from './tooltip-position';

const size = { width: 200, height: 80 };
const bounds = { width: 800, height: 400 };

describe('placeTooltipBox', () => {
  it('puts the box 12 right of and 12 above the pointer', () => {
    expect(TOOLTIP_CURSOR_GAP).toBe(12);
    expect(placeTooltipBox({ x: 300, y: 200 }, size, bounds)).toEqual({ x: 312, y: 108 });
  });

  it('flips left at the right edge and below at the top edge', () => {
    expect(placeTooltipBox({ x: 700, y: 200 }, size, bounds)).toEqual({ x: 488, y: 108 });
    expect(placeTooltipBox({ x: 300, y: 40 }, size, bounds)).toEqual({ x: 312, y: 52 });
  });

  it('stays inside the bounds when neither side fits', () => {
    // Too far down to go below either: clamped to the bottom edge.
    expect(placeTooltipBox({ x: 100, y: 20 }, { width: 200, height: 390 }, bounds)).toEqual({
      x: 112,
      y: 10,
    });
    // Wider than the bounds: left edge at 0.
    expect(placeTooltipBox({ x: 100, y: 200 }, { width: 900, height: 80 }, bounds).x).toBe(0);
  });
});
