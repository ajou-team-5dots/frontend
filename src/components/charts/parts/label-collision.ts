// Label collision rules shared by the charts (#89): boxes of value and axis labels, whether two
// come too close, and how far to move one so they do not. A rule moves a label only when the two
// collide, so where they do not (Figma's examples) every label keeps its Figma place. Pure, so
// the charts and the tests share it.

/** A label's box in the chart's px. */
export interface LabelBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Text anchor of an SVG label (textAnchor). */
export type LabelAnchor = 'start' | 'middle' | 'end';

/** Box of a label `width` × `height` at (x, y): x by its anchor, y its middle (central). */
export function labelBox(
  x: number,
  y: number,
  width: number,
  height: number,
  anchor: LabelAnchor = 'middle',
): LabelBox {
  let left = x - width / 2;
  if (anchor === 'start') left = x;
  else if (anchor === 'end') left = x - width;
  return { left, right: left + width, top: y - height / 2, bottom: y + height / 2 };
}

/** The box moved by (dx, dy). */
export const moveBox = (box: LabelBox, dx: number, dy: number): LabelBox => ({
  left: box.left + dx,
  right: box.right + dx,
  top: box.top + dy,
  bottom: box.bottom + dy,
});

/** Do the boxes come closer than `gap` on both axes (touching at `gap` does not count)? */
export function boxesOverlap(a: LabelBox, b: LabelBox, gap = 0): boolean {
  return (
    a.left < b.right + gap &&
    b.left < a.right + gap &&
    a.top < b.bottom + gap &&
    b.top < a.bottom + gap
  );
}

/** Up (≤ 0) that puts `box` `gap` above `fixed`; 0 when they do not collide. */
export function shiftUp(box: LabelBox, fixed: LabelBox, gap = 0): number {
  return boxesOverlap(box, fixed, gap) ? Math.min(0, fixed.top - gap - box.bottom) : 0;
}

/** Down (≥ 0) that puts `box` `gap` under `fixed`; 0 when they do not collide. */
export function shiftDown(box: LabelBox, fixed: LabelBox, gap = 0): number {
  return boxesOverlap(box, fixed, gap) ? Math.max(0, fixed.bottom + gap - box.top) : 0;
}

/** Left (≤ 0) that puts `box` `gap` left of `fixed`; 0 when they do not collide. */
export function shiftLeft(box: LabelBox, fixed: LabelBox, gap = 0): number {
  return boxesOverlap(box, fixed, gap) ? Math.min(0, fixed.left - gap - box.right) : 0;
}

/** Right (≥ 0) that puts `box` `gap` right of `fixed`; 0 when they do not collide. */
export function shiftRight(box: LabelBox, fixed: LabelBox, gap = 0): number {
  return boxesOverlap(box, fixed, gap) ? Math.max(0, fixed.right + gap - box.left) : 0;
}

/** What stackLabels did: each label's vertical shift, and the labels it could not clear. */
export interface StackedLabels {
  shifts: number[];
  /**
   * Indices of labels with no clear place between `minTop` and `maxBottom` (too many labels for
   * the height): they stay where they were (shift 0), drawn over the others, for the caller to
   * keep or mark.
   */
  unresolved: number[];
}

/**
 * Vertical shifts that keep value labels over bars apart (every label of a chart, so a pair and
 * its neighbours alike). From the lowest label up, each rises `gap` clear of every label already
 * placed; one that would rise above `minTop` (the top of the chart) drops under them instead,
 * onto its bar (labels there sit on a backing), but not past `maxBottom` (the baseline). A label
 * that fits neither way, or still overlaps after its tries, stays (unresolved). Labels that do
 * not collide stay (shift 0), so where nothing collides every label keeps its Figma place. null
 * entries (no label) stay.
 */
export function stackLabels(
  boxes: readonly (LabelBox | null)[],
  {
    gap = 0,
    minTop = Number.NEGATIVE_INFINITY,
    maxBottom = Number.POSITIVE_INFINITY,
  }: { gap?: number; minTop?: number; maxBottom?: number } = {},
): StackedLabels {
  const shifts = boxes.map(() => 0);
  const unresolved: number[] = [];
  const placed: LabelBox[] = [];
  const order = boxes
    .map((box, i) => ({ box, i }))
    .filter((item): item is { box: LabelBox; i: number } => item.box != null)
    .sort((p, q) => q.box.top - p.box.top || p.i - q.i);
  const firstHit = (moving: LabelBox) => placed.find((other) => boxesOverlap(moving, other, gap));
  // Each step clears one placed label, so twice their count is room for every one.
  const settle = (box: LabelBox, shift: (moving: LabelBox, fixed: LabelBox) => number) => {
    let current = box;
    for (let round = 0; round <= placed.length * 2; round += 1) {
      const hit = firstHit(current);
      if (!hit) return current;
      current = moveBox(current, 0, shift(current, hit));
    }
    return firstHit(current) ? null : current;
  };
  const inside = (moved: LabelBox | null) =>
    moved != null && moved.top >= minTop && moved.bottom <= maxBottom;
  order.forEach(({ box, i }) => {
    const up = settle(box, (moving, fixed) => shiftUp(moving, fixed, gap));
    const down = inside(up) ? up : settle(box, (moving, fixed) => shiftDown(moving, fixed, gap));
    if (down && inside(down)) {
      shifts[i] = down.top - box.top;
      placed.push(down);
    } else {
      unresolved.push(i);
      placed.push(box);
    }
  });
  return { shifts, unresolved: unresolved.sort((a, b) => a - b) };
}

/**
 * Label centers (top to bottom) at least `gap` apart: each pushed down from the one above; if
 * the last passes `max`, they are pushed back up from the foot.
 */
export function spreadLabels(centers: readonly number[], gap: number, max: number): number[] {
  const out = [...centers];
  for (let i = 1; i < out.length; i += 1) out[i] = Math.max(out[i], out[i - 1] + gap);
  const last = out.length - 1;
  if (last >= 0 && out[last] > max) {
    out[last] = max;
    for (let i = last - 1; i >= 0; i -= 1) out[i] = Math.min(out[i], out[i + 1] - gap);
  }
  return out;
}

/** A label on a line: its center x and width. */
export interface LineLabel {
  x: number;
  width: number;
}

/**
 * Which labels of one line to draw so none comes closer than `gap` to the next: from the left,
 * each that clears the last one kept; the last label is always kept (inner labels before it give
 * way, never the first). Indices of the labels kept, in order. All of them when they fit.
 */
export function thinLabels(labels: readonly LineLabel[], gap = 0): number[] {
  const clears = (a: LineLabel, b: LineLabel) => a.x + a.width / 2 + gap <= b.x - b.width / 2;
  const kept: number[] = [];
  labels.forEach((label, i) => {
    const last = kept.at(-1);
    if (last == null || clears(labels[last], label)) kept.push(i);
  });
  const end = labels.length - 1;
  if (end > 0 && kept.at(-1) !== end) {
    while (kept.length > 1 && !clears(labels[kept[kept.length - 1]], labels[end])) kept.pop();
    kept.push(end);
  }
  return kept;
}

/**
 * thinLabels for a scale centered on 0 (the A − B scales: "−44 −22 0 +22 +44"): the two ends and
 * the middle label always stay, and the others go in mirrored pairs, so the scale reads the same
 * both ways; a pair stays when its labels clear the labels kept beside them. Not an odd,
 * mirrored line: thinLabels.
 */
export function thinLabelsSymmetric(labels: readonly LineLabel[], gap = 0): number[] {
  const n = labels.length;
  if (n < 3 || n % 2 === 0) return thinLabels(labels, gap);
  const middle = (n - 1) / 2;
  const kept = new Set([0, middle, n - 1]);
  const clears = (a: LineLabel, b: LineLabel) => a.x + a.width / 2 + gap <= b.x - b.width / 2;
  const fits = (i: number) => {
    const left = Math.max(...[...kept].filter((k) => k < i));
    const right = Math.min(...[...kept].filter((k) => k > i));
    return clears(labels[left], labels[i]) && clears(labels[i], labels[right]);
  };
  for (let i = 1; i < middle; i += 1) {
    const mirror = n - 1 - i;
    if (fits(i) && fits(mirror)) {
      kept.add(i);
      kept.add(mirror);
    }
  }
  return [...kept].sort((a, b) => a - b);
}
