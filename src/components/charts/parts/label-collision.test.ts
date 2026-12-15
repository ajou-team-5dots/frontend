import { describe, expect, it } from 'vitest';

import {
  boxesOverlap,
  labelBox,
  moveBox,
  shiftDown,
  shiftLeft,
  shiftRight,
  shiftUp,
  spreadLabels,
  stackLabels,
  thinLabels,
  thinLabelsSymmetric,
} from './label-collision';

describe('labelBox', () => {
  it('places the box by its anchor, y in its middle', () => {
    expect(labelBox(100, 50, 40, 18)).toEqual({ left: 80, right: 120, top: 41, bottom: 59 });
    expect(labelBox(100, 50, 40, 18, 'start').left).toBe(100);
    expect(labelBox(100, 50, 40, 18, 'end').right).toBe(100);
  });
});

describe('boxesOverlap and the shifts', () => {
  const a = labelBox(100, 50, 40, 18);
  it('counts boxes closer than the gap, not boxes apart', () => {
    expect(boxesOverlap(a, labelBox(130, 50, 40, 18))).toBe(true);
    expect(boxesOverlap(a, labelBox(141, 50, 40, 18))).toBe(false);
    expect(boxesOverlap(a, labelBox(141, 50, 40, 18), 4)).toBe(true);
    expect(boxesOverlap(a, labelBox(100, 80, 40, 18))).toBe(false);
  });

  it('moves a colliding box clear by the gap, and leaves a clear one', () => {
    const b = labelBox(110, 55, 40, 18);
    expect(moveBox(b, 0, shiftUp(b, a, 2)).bottom).toBe(a.top - 2);
    expect(moveBox(b, 0, shiftDown(b, a, 2)).top).toBe(a.bottom + 2);
    expect(moveBox(b, shiftLeft(b, a, 2), 0).right).toBe(a.left - 2);
    expect(moveBox(b, shiftRight(b, a, 2), 0).left).toBe(a.right + 2);
    const far = labelBox(300, 50, 40, 18);
    expect([shiftUp(far, a), shiftDown(far, a), shiftLeft(far, a), shiftRight(far, a)]).toEqual([
      0, 0, 0, 0,
    ]);
  });
});

describe('stackLabels', () => {
  // Production's 처치율 pair at 1512: A 98.5% and B 92.9% over bars 36 apart.
  const a = labelBox(100, 40, 42, 18);
  const b = labelBox(136, 46, 38, 18);

  it('raises the higher label clear of the lower one', () => {
    const [up, stay] = stackLabels([a, b], { gap: 2 }).shifts;
    expect(stay).toBe(0);
    expect(boxesOverlap(moveBox(a, 0, up), b, 2)).toBe(false);
  });

  it('drops a label under the others when the rise would leave the chart', () => {
    // A would rise past 30: it drops under B instead (onto its own, higher bar).
    const [down, stay] = stackLabels([a, b], { gap: 2, minTop: 30 }).shifts;
    expect(stay).toBe(0);
    expect(down).toBeGreaterThan(0);
    expect(boxesOverlap(moveBox(a, 0, down), b, 2)).toBe(false);
  });

  it('clears a neighbour pair too, and leaves apart labels and gaps alone', () => {
    // Groups 45 apart (1280): B of one group runs into A of the next.
    const boxes = [a, b, labelBox(160, 44, 40, 18), null, labelBox(400, 40, 40, 18)];
    const { shifts, unresolved } = stackLabels(boxes, { gap: 2 });
    expect(unresolved).toEqual([]);
    const moved = boxes.map((box, i) => (box ? moveBox(box, 0, shifts[i]) : null));
    moved.forEach((one, i) =>
      moved.slice(i + 1).forEach((other) => {
        if (one && other) expect(boxesOverlap(one, other, 2)).toBe(false);
      }),
    );
    expect(shifts[4]).toBe(0);
  });
});

describe('spreadLabels', () => {
  it('pushes labels down from the top and back up from the foot', () => {
    expect(spreadLabels([10, 15, 50], 20, 342)).toEqual([10, 30, 50]);
    expect(spreadLabels([300, 330, 335], 20, 342)).toEqual([300, 322, 342]);
  });
});

describe('stackLabels within the chart', () => {
  it('keeps a dropped label above the baseline (maxBottom)', () => {
    const a = labelBox(100, 40, 42, 18);
    const b = labelBox(136, 46, 38, 18);
    const { shifts, unresolved } = stackLabels([a, b], { gap: 2, minTop: 30, maxBottom: 80 });
    expect(unresolved).toEqual([]);
    expect(moveBox(a, 0, shifts[0]).bottom).toBeLessThanOrEqual(80);
  });

  it('leaves a label with no clear place where it was and reports it (too many for the height)', () => {
    // Three labels on one spot in a 55-high plot: one stays, one rises above it, the third has
    // no room above (0) or under (55).
    const boxes = [labelBox(100, 30, 40, 18), labelBox(100, 30, 40, 18), labelBox(100, 30, 40, 18)];
    const { shifts, unresolved } = stackLabels(boxes, { gap: 2, minTop: 0, maxBottom: 55 });
    expect(unresolved).toHaveLength(1);
    expect(shifts[unresolved[0]]).toBe(0);
    const resolved = boxes
      .map((box, i) => (unresolved.includes(i) ? null : moveBox(box, 0, shifts[i])))
      .filter((box): box is NonNullable<typeof box> => box != null);
    expect(resolved).toHaveLength(2);
    expect(boxesOverlap(resolved[0], resolved[1], 2)).toBe(false);
    resolved.forEach((box) => {
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(55);
    });
  });
});

describe('thinLabels', () => {
  const line = (xs: readonly number[], width = 26) => xs.map((x) => ({ x, width }));

  it('keeps every label that fits', () => {
    expect(thinLabels(line([0, 60, 120, 180]), 4)).toEqual([0, 1, 2, 3]);
  });

  it('drops inner labels that would touch, keeping both ends (a count scale: 0 … 300)', () => {
    expect(thinLabels(line([0, 29, 58, 87]), 4)).toEqual([0, 3]);
    expect(thinLabels(line([0, 25, 50, 75, 100, 125]), 4)).toEqual([0, 2, 5]);
  });
});

describe('thinLabelsSymmetric (A − B 증감 눈금)', () => {
  const line = (xs: readonly number[], width = 26) => xs.map((x) => ({ x, width }));

  it('keeps the ends and 0, and the rest in mirrored pairs (a 1536 scale: −44 … +44)', () => {
    expect(thinLabelsSymmetric(line([0, 29, 58, 87, 116]), 4)).toEqual([0, 2, 4]);
    // Seven labels 25 apart: ±1 and ±2 do not fit beside 0 and the ends; only those three stay.
    expect(thinLabelsSymmetric(line([0, 25, 50, 75, 100, 125, 150]), 4)).toEqual([0, 3, 6]);
    // 30 apart every label fits.
    expect(thinLabelsSymmetric(line([0, 30, 60, 90, 120, 150, 180]), 4)).toEqual([
      0, 1, 2, 3, 4, 5, 6,
    ]);
  });

  it('never keeps one side of a pair (greedy thinLabels would: 0 2 4 6 of seven)', () => {
    const labels = line([0, 22, 44, 66, 88, 110, 132], 20);
    expect(thinLabels(labels, 4)).toEqual([0, 2, 4, 6]);
    const kept = thinLabelsSymmetric(labels, 4);
    expect(kept.every((i) => kept.includes(6 - i))).toBe(true);
  });
});
