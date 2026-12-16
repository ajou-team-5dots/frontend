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

/** The open tooltip, the chart box (ChartContainer) and what could clip the tooltip. */
export interface TooltipProbe {
  tooltip: DOMRect;
  chart: DOMRect;
  /** The band cursor, when there is one. */
  band?: DOMRect;
  /** The first element between the tooltip and the chart box that clips overflow, if any. */
  clippedBy: Element | null;
}

export function probeTooltip(root: Element): TooltipProbe | null {
  const tooltip = root.querySelector('.recharts-tooltip-wrapper > *');
  const chart = tooltip?.closest('[data-slot="chart"]');
  if (!tooltip || !chart) return null;
  let clippedBy: Element | null = null;
  for (let el = tooltip.parentElement; el && el !== chart; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
      clippedBy = el;
      break;
    }
  }
  return {
    tooltip: tooltip.getBoundingClientRect(),
    chart: chart.getBoundingClientRect(),
    band: root.querySelector('rect.recharts-tooltip-cursor')?.getBoundingClientRect(),
    clippedBy,
  };
}

/** y tick labels (every value axis) with the svg box they must stay inside. */
export interface YTickProbe {
  svg: DOMRect;
  ticks: { text: string; box: DOMRect }[];
}

export function probeYTicks(root: Element): YTickProbe | null {
  const svg = root.querySelector('svg.recharts-surface');
  if (!svg) return null;
  const texts = [...svg.querySelectorAll('.recharts-yAxis-tick-labels text')];
  return {
    svg: svg.getBoundingClientRect(),
    ticks: texts.map((text) => ({
      text: text.textContent ?? '',
      box: text.getBoundingClientRect(),
    })),
  };
}

/** Each chart's line ends, y label column and x labels (svg x axis ticks or ChartXAxisLabels). */
export interface XLabelRowProbe {
  /** Plot left (the baseline's left end) − svg left: the y label column width. */
  yColumn: number;
  /** x of the first and last points (the line curves' outer ends). */
  firstPoint: number;
  lastPoint: number;
  firstLabel: DOMRect;
  lastLabel: DOMRect;
  /** Every x label, left to right. */
  labels: DOMRect[];
}

export function probeXLabelRows(root: Element): XLabelRowProbe[] {
  return [...root.querySelectorAll('[data-slot="chart"]')].flatMap((chart) => {
    const svg = chart.querySelector('svg.recharts-surface');
    const baseline = chart.querySelector('[data-chart-line="baseline"]');
    const curves = [...chart.querySelectorAll('.recharts-line-curve')].map((curve) =>
      curve.getBoundingClientRect(),
    );
    const ticks = [...chart.querySelectorAll('.recharts-xAxis-tick-labels text')];
    const labels = (
      ticks.length > 0 ? ticks : [...chart.querySelectorAll('[data-slot="chart-x-labels"] > *')]
    ).map((label) => label.getBoundingClientRect());
    const first = labels.at(0);
    const last = labels.at(-1);
    if (!svg || !baseline || curves.length === 0 || !first || !last) return [];
    return [
      {
        yColumn: baseline.getBoundingClientRect().left - svg.getBoundingClientRect().left,
        firstPoint: Math.min(...curves.map((box) => box.left)),
        lastPoint: Math.max(...curves.map((box) => box.right)),
        firstLabel: first,
        lastLabel: last,
        labels,
      },
    ];
  });
}

/** A client point (viewport pixels). */
export interface ProbePoint {
  x: number;
  y: number;
}

/**
 * Moves a pointer to `target` at the share (fx, fy) of its box, as a mouse would: pointermove for
 * the tooltip placement (useChartPointer), mousemove/mouseover for recharts and hover handlers.
 * Returns the point.
 */
let lastTarget: Element | null = null;

export function pointAt(target: Element, fx = 0.5, fy = 0.5): ProbePoint {
  // Leave the element pointed at before, as a mouse moving over would.
  if (lastTarget && lastTarget !== target && lastTarget.isConnected) {
    const out = { bubbles: true, cancelable: true, pointerType: 'mouse' };
    lastTarget.dispatchEvent(new PointerEvent('pointerout', out));
    lastTarget.dispatchEvent(new PointerEvent('pointerleave', { ...out, bubbles: false }));
    lastTarget.dispatchEvent(new MouseEvent('mouseout', out));
    lastTarget.dispatchEvent(new MouseEvent('mouseleave', { ...out, bubbles: false }));
  }
  lastTarget = target;
  const box = target.getBoundingClientRect();
  const point = { x: box.left + box.width * fx, y: box.top + box.height * fy };
  const init = {
    bubbles: true,
    cancelable: true,
    clientX: point.x,
    clientY: point.y,
    pointerType: 'mouse',
  };
  target.dispatchEvent(new PointerEvent('pointerover', init));
  target.dispatchEvent(new PointerEvent('pointerenter', { ...init, bubbles: false }));
  target.dispatchEvent(new MouseEvent('mouseover', init));
  target.dispatchEvent(new MouseEvent('mouseenter', { ...init, bubbles: false }));
  target.dispatchEvent(new PointerEvent('pointermove', init));
  target.dispatchEvent(new MouseEvent('mousemove', init));
  return point;
}

/** The open tooltip box of a chart (recharts or pointer tooltip), its card and its rows. */
export interface PointerTooltipProbe {
  box: DOMRect;
  /** The chart box the tooltip must stay inside (ChartContainer, or the chart's own figure). */
  card: DOMRect;
  pointerEvents: string;
  /** Row names, top to bottom. */
  rows: string[];
}

export function probePointerTooltip(root: Element): PointerTooltipProbe | null {
  const layer = [...root.querySelectorAll('[data-slot="chart-tooltip-layer"]')].find(
    (item) => item.childElementCount > 0,
  );
  const box =
    layer?.querySelector('[data-slot="chart-pointer-tooltip"]') ??
    layer?.querySelector('[data-slot="chart-tooltip"]');
  const card = layer?.parentElement;
  if (!box || !card) return null;
  return {
    box: box.getBoundingClientRect(),
    card: card.getBoundingClientRect(),
    pointerEvents: getComputedStyle(box).pointerEvents,
    rows: [...box.querySelectorAll('[data-slot="chart-tooltip-label"]')].map(
      (row) => row.textContent ?? '',
    ),
  };
}

/** How the box sits by the pointer: 12 right or left of it, 12 above or below it (or clamped). */
export function tooltipGap(probe: PointerTooltipProbe, pointer: ProbePoint) {
  const { box, card } = probe;
  return {
    right: box.left - pointer.x,
    left: pointer.x - box.right,
    above: pointer.y - box.bottom,
    below: box.top - pointer.y,
    inside:
      box.left >= card.left - 0.5 &&
      box.right <= card.right + 0.5 &&
      box.top >= card.top - 0.5 &&
      box.bottom <= card.bottom + 0.5,
  };
}

/** The open tooltip's title and rows ([name, value]) in a chart's tooltip layer. */
export function probeTooltipText(root: Element) {
  const box = [
    ...root.querySelectorAll('[data-slot="chart-tooltip-layer"] [data-slot="chart-tooltip"]'),
  ][0];
  if (!box) throw new Error('tooltip not open');
  return {
    title: box.querySelector('p')?.textContent ?? null,
    rows: [...box.querySelectorAll('[data-slot="chart-tooltip-row"]')].map((row) => [
      row.querySelector('[data-slot="chart-tooltip-label"]')?.textContent ?? '',
      row.lastElementChild?.textContent ?? '',
    ]),
  };
}

/** Whether any chart tooltip is open under `root`. */
export const tooltipOpen = (root: Element) =>
  root.querySelector('[data-slot="chart-tooltip-layer"] [data-slot="chart-tooltip"]') !== null;
