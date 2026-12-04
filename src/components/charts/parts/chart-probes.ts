// DOM reads for chart play tests (stories only). Plain functions without storybook/test, so the
// stories make the assertions; every box is in viewport pixels (getBoundingClientRect).

/** The tooltip band cursor and the bar shapes standing in its band. */
export interface BandCursorProbe {
  cursor: SVGRectElement;
  /** Bar shapes (recharts-rectangle) whose center falls inside the band. */
  barsInBand: Element[];
  /** How many of those come before the cursor in DOM order (drawn under it, so hidden). */
  barsUnderCursor: number;
}

const BAR_SHAPE = '.recharts-bar-rectangle .recharts-rectangle';

export function probeBandCursor(root: Element): BandCursorProbe | null {
  const cursor = root.querySelector<SVGRectElement>('rect.recharts-tooltip-cursor');
  if (!cursor) return null;
  const band = cursor.getBoundingClientRect();
  const barsInBand = [...root.querySelectorAll(BAR_SHAPE)].filter((bar) => {
    const box = bar.getBoundingClientRect();
    const center = box.left + box.width / 2;
    return box.height > 0 && center > band.left && center < band.right;
  });
  // querySelectorAll lists in document order, the order SVG paints in.
  const painted = [...root.querySelectorAll(`rect.recharts-tooltip-cursor, ${BAR_SHAPE}`)];
  const cursorAt = painted.indexOf(cursor);
  const barsUnderCursor = barsInBand.filter((bar) => painted.indexOf(bar) < cursorAt).length;
  return { cursor, barsInBand, barsUnderCursor };
}
