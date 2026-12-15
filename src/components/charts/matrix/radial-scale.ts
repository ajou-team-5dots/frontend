// Color steps of the location maps (방사형 히트맵) and what their scale legends say. Plain module
// so the boundaries are unit tested (radial-scale.test.ts); the chart turns levels into colors
// and positions.

/** The view's steps: seq-teal 1–6 over sixths of the map's maximum (dungeon.js polar). */
export const COUNT_LEVELS = 6;
/** A − B steps each way: change/increase · decrease 1–3 over thirds of the largest change. */
export const DIFF_LEVELS = 3;

/** 0 = no records, 1–6 = ceil(count / max × 6) (dungeon.js polar, line 132). */
export function countLevel(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(COUNT_LEVELS, Math.max(1, Math.ceil((count / max) * COUNT_LEVELS)));
}

/** 0 = no change, ±1–3 = ceil(|A − B| / largest change × 3), signed like the change. */
export function diffLevel(diff: number, max: number): number {
  if (diff === 0 || max <= 0) return 0;
  const level = Math.min(DIFF_LEVELS, Math.max(1, Math.ceil((Math.abs(diff) / max) * DIFF_LEVELS)));
  return diff > 0 ? level : -level;
}

/** One label of a scale: under swatch `index` (center) or at the edge before it. */
export interface ScaleLabelSpec {
  index: number;
  edge: boolean;
  value: number;
}

export interface ScaleSpec {
  /** Level of each swatch, left to right (0 = the empty step: track / no change). */
  levels: number[];
  labels: ScaleLabelSpec[];
  /**
   * Whole values each swatch covers, [low, high] (signed for A − B; equal ends for one value),
   * for the scale's accessible name.
   */
  ranges: [number, number][];
}

/** The levels a map can reach; with whole counts up to the step count, only those it hits. */
function reachable(max: number, steps: number, levelAt: (value: number) => number): number[] {
  if (max <= 0) return [];
  if (max > steps) return Array.from({ length: steps }, (_, i) => i + 1);
  return [...new Set(Array.from({ length: max }, (_, i) => levelAt(i + 1)))];
}

/**
 * Largest whole count of step k: ceil(v / max × n) = k up to max × k / n, so its floor (a round
 * would say 17 for step 1 of 100, but 17 is step 2).
 */
const upperBound = (max: number, level: number, steps: number) => Math.floor((max * level) / steps);

/** Whole values of step `level` (1-based) of `steps` up to `max`: [previous bound + 1, bound]. */
const rangeOf = (max: number, level: number, steps: number): [number, number] => [
  level === 1 ? 1 : upperBound(max, level - 1, steps) + 1,
  level === steps ? max : upperBound(max, level, steps),
];

/**
 * The view's scale: the empty step, then seq-teal. A few whole counts (사망 0–3: max ≤ 6) put each
 * count under its own swatch; otherwise "0" under the empty step and each boundary carries the
 * largest count of the step on its left.
 */
export function countScale(max: number): ScaleSpec {
  const reached = reachable(max, COUNT_LEVELS, (value) => countLevel(value, max));
  const levels = [0, ...reached];
  if (max <= COUNT_LEVELS) {
    return {
      levels,
      labels: levels.map((_, i) => ({ index: i, edge: false, value: i })),
      ranges: levels.map((_, i): [number, number] => [i, i]),
    };
  }
  return {
    levels,
    ranges: [[0, 0], ...reached.map((level) => rangeOf(max, level, COUNT_LEVELS))],
    labels: [
      { index: 0, edge: false, value: 0 },
      ...reached.slice(0, -1).map((level) => ({
        index: level + 1,
        edge: true,
        value: upperBound(max, level, COUNT_LEVELS),
      })),
    ],
  };
}

/**
 * The A − B scale: decrease 3 … 1, no change, increase 1 … 3. A small largest change (사망 ±1: max
 * ≤ 3) puts each change under its own swatch (−1 · 0 · +1); otherwise "0" under the middle and
 * the inner boundaries carry the largest change of the step nearer 0.
 */
export function diffScale(max: number): ScaleSpec {
  const reached = reachable(max, DIFF_LEVELS, (value) => diffLevel(value, max));
  const levels = [...[...reached].reverse().map((level) => -level), 0, ...reached];
  const middle = reached.length;
  if (max <= DIFF_LEVELS) {
    return {
      levels,
      labels: levels.map((_, i) => ({ index: i, edge: false, value: i - middle })),
      ranges: levels.map((_, i): [number, number] => [i - middle, i - middle]),
    };
  }
  const inner = reached.slice(0, -1);
  return {
    levels,
    ranges: levels.map((level): [number, number] => {
      if (level === 0) return [0, 0];
      const [low, high] = rangeOf(max, Math.abs(level), DIFF_LEVELS);
      return level > 0 ? [low, high] : [-high, -low];
    }),
    labels: [
      ...[...inner].reverse().map((level) => ({
        index: middle - level,
        edge: true,
        value: -upperBound(max, level, DIFF_LEVELS),
      })),
      { index: middle, edge: false, value: 0 },
      ...inner.map((level) => ({
        index: middle + 1 + level,
        edge: true,
        value: upperBound(max, level, DIFF_LEVELS),
      })),
    ],
  };
}
