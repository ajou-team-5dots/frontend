import { describe, expect, it } from 'vitest';

import { countLevel, countScale, diffLevel, diffScale } from './radial-scale';

const values = (labels: { value: number }[]) => labels.map((label) => label.value);

describe('countScale', () => {
  it('labels each boundary with the largest count of the step on its left (max 100)', () => {
    const scale = countScale(100);
    expect(scale.levels).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(values(scale.labels)).toEqual([0, 16, 33, 50, 66, 83]);
    // 16 is still step 1 and 17 is step 2: the label is the step's whole upper bound.
    expect([countLevel(16, 100), countLevel(17, 100)]).toEqual([1, 2]);
    expect(scale.labels.slice(1).map((label) => [label.index, label.edge])).toEqual([
      [2, true],
      [3, true],
      [4, true],
      [5, true],
      [6, true],
    ]);
  });

  it('gives each swatch its whole range for the accessible name', () => {
    expect(countScale(100).ranges).toEqual([
      [0, 0],
      [1, 16],
      [17, 33],
      [34, 50],
      [51, 66],
      [67, 83],
      [84, 100],
    ]);
    expect(countScale(3).ranges).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it('keeps every boundary between its two steps for any maximum', () => {
    for (let max = 7; max <= 500; max += 1) {
      countScale(max)
        .labels.slice(1)
        .forEach((label) => {
          const left = label.index - 1;
          expect(countLevel(label.value, max)).toBeLessThanOrEqual(left);
          expect(countLevel(label.value + 1, max)).toBeGreaterThan(left);
        });
    }
  });

  it('puts each count under its own swatch when there are a few (사망 0–3)', () => {
    const scale = countScale(3);
    expect(scale.levels).toEqual([0, 2, 4, 6]);
    expect(scale.labels).toEqual(
      [0, 1, 2, 3].map((value) => ({ index: value, edge: false, value })),
    );
  });

  it('is the empty step alone without records', () => {
    expect(countScale(0)).toEqual({
      levels: [0],
      labels: [{ index: 0, edge: false, value: 0 }],
      ranges: [[0, 0]],
    });
  });
});

describe('diffScale', () => {
  it('labels the inner boundaries with the largest change of the step nearer 0 (max 4)', () => {
    const scale = diffScale(4);
    expect(scale.levels).toEqual([-3, -2, -1, 0, 1, 2, 3]);
    expect(values(scale.labels)).toEqual([-2, -1, 0, 1, 2]);
    expect(scale.labels.map((label) => label.index)).toEqual([1, 2, 3, 5, 6]);
    // 3 is step 3 (the darkest), so the boundary before it says 2, not 3.
    expect([diffLevel(2, 4), diffLevel(3, 4), diffLevel(-3, 4)]).toEqual([2, 3, -3]);
  });

  it('gives each swatch its signed range (max 4)', () => {
    expect(diffScale(4).ranges).toEqual([
      [-4, -3],
      [-2, -2],
      [-1, -1],
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 4],
    ]);
    expect(diffScale(1).ranges).toEqual([
      [-1, -1],
      [0, 0],
      [1, 1],
    ]);
  });

  it('keeps every boundary between its two steps for any largest change', () => {
    for (let max = 4; max <= 500; max += 1) {
      diffScale(max)
        .labels.filter((label) => label.edge)
        .forEach((label) => {
          const nearer = Math.abs(label.value);
          const step = Math.abs(diffLevel(label.value, max));
          expect(step).toBeLessThanOrEqual(Math.abs(diffLevel(nearer, max)));
          expect(Math.abs(diffLevel(nearer + 1, max))).toBe(step + 1);
        });
    }
  });

  it('puts each change under its own swatch when the largest is 1 (사망 ±1)', () => {
    const scale = diffScale(1);
    expect(scale.levels).toEqual([-3, 0, 3]);
    expect(scale.labels).toEqual([
      { index: 0, edge: false, value: -1 },
      { index: 1, edge: false, value: 0 },
      { index: 2, edge: false, value: 1 },
    ]);
  });

  it('shows the steps a largest change of 2 reaches (−2 · −1 · 0 · +1 · +2)', () => {
    const scale = diffScale(2);
    expect(scale.levels).toEqual([-3, -2, 0, 2, 3]);
    expect(values(scale.labels)).toEqual([-2, -1, 0, 1, 2]);
  });
});
