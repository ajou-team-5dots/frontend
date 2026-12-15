import type {
  expect as storybookExpect,
  fireEvent as storybookFireEvent,
  waitFor as storybookWaitFor,
} from 'storybook/test';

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

interface ColumnPlayTools extends PlayTools {
  fireEvent: typeof storybookFireEvent;
}

interface ColumnTooltipCheck {
  /** The date (x label) to point at, e.g. "11/25". */
  date: string;
  /** Column right (default): 8 right of the column's middle; 'left': 8 left of it. */
  side?: 'right' | 'left';
  /** The box title, e.g. "11/25 · 교전 수". */
  title: string;
  /** Row names in order. */
  rows: readonly string[];
  /** Row values in order, when checked. */
  values?: readonly string[];
  /** The hover guide (line cursor) is drawn at the column's middle (line charts). */
  guide?: boolean;
  /**
   * The column's middle on screen, read off the drawn marks (a point, a bar pair). Default the
   * center of the date's x label.
   */
  middle?: () => number;
}

/** Gap from a column tooltip to its column's middle (Figma Hover Target Tooltip anchor). */
const COLUMN_GAP = 8;

/** Middle of a date's column on screen: the center of its x label. */
export function columnMiddle(canvasElement: HTMLElement, date: string): number {
  const label = [...canvasElement.querySelectorAll('svg.recharts-surface text')].find(
    (text) => text.textContent === date,
  );
  if (!label) throw new Error(`${date} label not found`);
  const box = label.getBoundingClientRect();
  return box.left + box.width / 2;
}

/** Scrolls the chart's sideways region (ChartScroll) to `left`. */
export function scrollChart(canvasElement: HTMLElement, left: number) {
  const region = canvasElement.querySelector<HTMLElement>('[role="region"]');
  if (!region) throw new Error('scroll region not found');
  region.scrollLeft = left;
  region.dispatchEvent(new Event('scroll'));
}

/**
 * Returns the check for tooltips pinned to a date's column (ChartTooltip anchorTo="column"):
 * points at the date's column, then checks the title and rows, the box 8 right (or, flipped, 8
 * left) of the column's middle, its top on the top grid line (Figma: the hover area's top is
 * the top grid line), inside the card, not clipped on the way to it, pointer-events none, and
 * the guide at the middle when asked.
 */
export const columnTooltipCheck =
  ({ expect, waitFor, fireEvent }: ColumnPlayTools) =>
  async (
    canvasElement: HTMLElement,
    {
      date,
      side = 'right',
      title,
      rows,
      values,
      guide = false,
      middle: middleOf = () => columnMiddle(canvasElement, date),
    }: ColumnTooltipCheck,
  ) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    const plot = svg.getBoundingClientRect();
    const at = { clientX: middleOf(), clientY: plot.top + plot.height / 2 };
    fireEvent.pointerMove(svg, at);
    fireEvent.mouseMove(svg, at);
    await waitFor(() => {
      const layer = canvasElement.querySelector('[data-slot="chart-tooltip-layer"]');
      const box = layer?.querySelector<HTMLElement>('[data-slot="chart-tooltip"]');
      const card = layer?.parentElement;
      if (!box || !card) throw new Error('tooltip not open');
      expect(box.querySelector('p')?.textContent).toBe(title);
      const rowEls = [...box.querySelectorAll('[data-slot="chart-tooltip-row"]')];
      expect(
        rowEls.map((row) => row.querySelector('[data-slot="chart-tooltip-label"]')?.textContent),
      ).toEqual(rows);
      if (values) expect(rowEls.map((row) => row.lastElementChild?.textContent)).toEqual(values);
      const b = box.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const middle = middleOf();
      const gap = side === 'right' ? b.left - middle : middle - b.right;
      expect(Math.abs(gap - COLUMN_GAP), `${date}: gap to the column's middle`).toBeLessThanOrEqual(
        0.5,
      );
      // The top grid line's 1px stroke starts at the plot top; its <line> box is the stroke's
      // middle, half a pixel lower. Figma: the hover area's top is the grid rectangle's top.
      const gridTop =
        Math.min(
          ...[...card.querySelectorAll('[data-chart-line="grid"]')].map(
            (line) => line.getBoundingClientRect().top,
          ),
        ) - 0.5;
      expect(Math.abs(b.top - gridTop), `${date}: top to the top grid line`).toBeLessThanOrEqual(
        0.5,
      );
      expect(b.left).toBeGreaterThanOrEqual(c.left - 0.5);
      expect(b.right).toBeLessThanOrEqual(c.right + 0.5);
      for (let el = box.parentElement; el && el !== card; el = el.parentElement) {
        expect(getComputedStyle(el).overflowX).toBe('visible');
      }
      expect(getComputedStyle(box).pointerEvents).toBe('none');
      if (guide) {
        const cursor = card.querySelector('.recharts-tooltip-cursor');
        if (!cursor) throw new Error('guide not drawn');
        const g = cursor.getBoundingClientRect();
        expect(Math.abs(g.left + g.width / 2 - middle), `${date}: guide`).toBeLessThanOrEqual(0.5);
      }
    });
  };

/** The open tooltip box in the chart's tooltip layer. */
export function tooltipBox(canvasElement: HTMLElement) {
  return canvasElement.querySelector<HTMLElement>(
    '[data-slot="chart-tooltip-layer"] [data-slot="chart-tooltip"]',
  );
}

/**
 * Returns the check that a pinned tooltip hides once its column scrolls out of sight (a still
 * pointer, a trackpad scroll): call it with the tooltip open on a date near the start.
 */
export const columnHiddenCheck =
  ({ expect, waitFor }: PlayTools) =>
  async (canvasElement: HTMLElement) => {
    await waitFor(() => expect(tooltipBox(canvasElement)).not.toBeNull());
    scrollChart(canvasElement, 99999);
    await waitFor(() => {
      const box = tooltipBox(canvasElement);
      expect(box && getComputedStyle(box).visibility).toBe('hidden');
    });
  };

interface ColumnKeyboardCheck {
  /** Box titles, date by date from the first: focus opens the first, → steps to the next. */
  titles: readonly string[];
  /** The i-th column's middle on screen, read off the drawn marks. */
  middle: (index: number) => number;
}

/**
 * Returns the keyboard check of a pinned tooltip: focuses the chart (recharts opens the first
 * date), steps → through `titles`, and at every date checks the box is visible, 8 beside the
 * column's middle, and the column inside the scroll region (scrolled into view when needed).
 */
export const columnKeyboardCheck =
  ({ expect, waitFor, fireEvent }: ColumnPlayTools) =>
  async (canvasElement: HTMLElement, { titles, middle }: ColumnKeyboardCheck) => {
    const svg = canvasElement.querySelector<SVGSVGElement>('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    const region = canvasElement.querySelector<HTMLElement>('[role="region"]');
    svg.focus();
    // recharts applies one key a frame, so each step waits for its date before the next key.
    await titles.reduce(async (previous, title, i) => {
      await previous;
      if (i > 0) fireEvent.keyDown(svg, { key: 'ArrowRight' });
      await waitFor(() => {
        const box = tooltipBox(canvasElement);
        if (!box) throw new Error('tooltip not open');
        expect(box.querySelector('p')?.textContent).toBe(title);
        expect(getComputedStyle(box).visibility).toBe('visible');
        const b = box.getBoundingClientRect();
        const m = middle(i);
        const gap = b.left > m ? b.left - m : m - b.right;
        expect(Math.abs(gap - COLUMN_GAP), `${title}: gap`).toBeLessThanOrEqual(0.5);
        if (region) {
          const view = region.getBoundingClientRect();
          expect(m).toBeGreaterThanOrEqual(view.left);
          expect(m).toBeLessThanOrEqual(view.right);
        }
      });
    }, Promise.resolve());
  };
