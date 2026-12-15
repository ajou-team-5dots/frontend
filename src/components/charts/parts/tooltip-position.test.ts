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

  it('takes the roomier side when neither side fits', () => {
    const wide = { width: 300, height: 80 };
    const narrow = { width: 400, height: 400 };
    // Pointer at 150 of 400: 238 room right, 138 left → right, clamped to the right edge.
    expect(placeTooltipBox({ x: 150, y: 200 }, wide, narrow).x).toBe(100);
    // Pointer at 260: 128 right, 248 left → left, clamped to the left edge.
    expect(placeTooltipBox({ x: 260, y: 200 }, wide, narrow).x).toBe(0);
    // Same up and down: 60 above, 310 below a 340-high box → below, clamped to the bottom.
    expect(placeTooltipBox({ x: 100, y: 72 }, { width: 100, height: 340 }, narrow).y).toBe(60);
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
