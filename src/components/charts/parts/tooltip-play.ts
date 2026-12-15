import type { expect as storybookExpect, waitFor as storybookWaitFor } from 'storybook/test';

import { pointAt, probePointerTooltip, tooltipGap } from './chart-probes';
import { TOOLTIP_CURSOR_GAP } from './tooltip-position';

// Story play checks of the shared tooltip rule (tooltip-position.ts), for every chart's hover
// story: the box 12 from the pointer, inside the card, never taking the pointer, rows in order.
// Only stories may import storybook (a devDependency), so a story hands in its expect and waitFor:
// `const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });`.

interface PlayTools {
  expect: typeof storybookExpect;
  waitFor: typeof storybookWaitFor;
}

interface PointerTooltipCheck {
  /** Where to point on the target, as shares of its box. Default the middle. */
  fx?: number;
  fy?: number;
  /**
   * The side the box should open on: right of the pointer (default), flipped left, or 'clamped'
   * for a card too narrow for either (held at its left or right edge).
   */
  side?: 'right' | 'left' | 'clamped';
  /** Row names in order, e.g. ['교전 수 · 조회 A', '교전 수 · 비교 B', …]. */
  rows?: readonly string[];
}

const near = (value: number) => Math.abs(value - TOOLTIP_CURSOR_GAP) <= 0.5;

/**
 * Returns the check: points at `target` and checks the open tooltip: pointer-events none, inside its card (a box
 * taller than the card: top at the card's top), 12 right
 * (or, flipped, left) of the pointer and 12 above or below it (or held at the card's top or
 * bottom edge when neither fits), and its rows when given.
 */
export const pointerTooltipCheck =
  ({ expect, waitFor }: PlayTools) =>
  async (
    canvasElement: HTMLElement,
    target: Element,
    { fx = 0.5, fy = 0.5, side = 'right', rows }: PointerTooltipCheck = {},
  ) => {
    const pointer = pointAt(target, fx, fy);
    await waitFor(() => {
      const probe = probePointerTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not open');
      const gap = tooltipGap(probe, pointer);
      expect(probe.pointerEvents).toBe('none');
      // A box taller than its card keeps its top at the card's top (and runs past the bottom).
      if (probe.box.height > probe.card.height) {
        expect(Math.abs(probe.box.top - probe.card.top)).toBeLessThanOrEqual(0.5);
        expect(probe.box.left).toBeGreaterThanOrEqual(probe.card.left - 0.5);
        expect(probe.box.right).toBeLessThanOrEqual(probe.card.right + 0.5);
      } else {
        expect(gap.inside).toBe(true);
      }
      if (side === 'clamped') {
        const atSide =
          Math.abs(probe.box.left - probe.card.left) <= 0.5 ||
          Math.abs(probe.box.right - probe.card.right) <= 0.5;
        expect(atSide).toBe(true);
      } else {
        expect(near(side === 'right' ? gap.right : gap.left)).toBe(true);
      }
      const atEdge =
        Math.abs(probe.box.top - probe.card.top) <= 0.5 ||
        Math.abs(probe.box.bottom - probe.card.bottom) <= 0.5;
      expect(near(gap.above) || near(gap.below) || atEdge).toBe(true);
      if (rows) expect(probe.rows).toEqual(rows);
    });
  };
