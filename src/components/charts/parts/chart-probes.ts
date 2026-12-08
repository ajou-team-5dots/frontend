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
