import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, fn, waitFor, within } from 'storybook/test';

import { probeTooltip, probeYTicks } from '../parts/chart-probes';
import { pointerTooltipCheck } from '../parts/tooltip-play';
import { GroupedStackedColumnChart } from './grouped-stacked-column-chart';
import type { GroupedStackDatum } from './grouped-stacked-column-stacks';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

// Figma 326:1165 example (segment heights read back to counts, ±10).
const WEEK: GroupedStackDatum[] = [
  {
    date: '11/23',
    values: { kill: [506, 660, 1232, 924, 616, 770], gather: [2000, 640, 336, 168] },
  },
  { date: '11/24', values: { kill: [242, 198, 330, 264, 220, 242], gather: [560, 264, 192, 80] } },
  {
    date: '11/25',
    values: { kill: [528, 726, 1320, 945, 660, 704], gather: [2080, 880, 656, 320] },
  },
  {
    date: '11/26',
    values: { kill: [330, 418, 682, 528, 396, 440], gather: [1120, 448, 328, 184] },
  },
  { date: '11/27', values: { kill: [264, 352, 506, 396, 308, 374], gather: [736, 344, 208, 112] } },
  {
    date: '11/28',
    values: { kill: [352, 418, 726, 550, 396, 572], gather: [1520, 704, 448, 208] },
  },
  {
    date: '11/29',
    values: { kill: [242, 330, 528, 374, 308, 264], gather: [1080, 448, 288, 128] },
  },
];

// 14 days: more than 7 dates, so the plot scrolls sideways (issue #12 rule).
const TWO_WEEKS: GroupedStackDatum[] = [
  ...WEEK.map((datum, i) => ({ ...datum, date: `11/${String(16 + i).padStart(2, '0')}` })),
  ...WEEK,
];

// Large counts over 14 days, as on the main screen: the axis tops out at 20,000 (five-digit
// labels) and the plot scrolls sideways.
const LARGE: GroupedStackDatum[] = Array.from({ length: 14 }, (_, i) => {
  const scale = 0.8 + (i % 5) * 0.1;
  const values = (counts: number[]) => counts.map((count) => Math.round(count * scale));
  return {
    date: `11/${String(17 + i).padStart(2, '0')}`,
    values: {
      kill: values([1500, 2200, 3600, 2800, 1900, 1700]),
      gather: values([5200, 2100, 1300, 600]),
    },
  };
});

const meta = {
  title: 'Charts/구성/묶은 누적 세로 막대',
  component: GroupedStackedColumnChart,
  args: {
    label: '처치 · 채집 진행 현황',
    data: WEEK,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1165` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupedStackedColumnChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('횟수 (회)')).toBeInTheDocument();
    await expect(canvas.getByText('유일')).toBeInTheDocument();
    await expect(await canvas.findByText('5,000')).toBeInTheDocument();
    // Figma 326:1165: each column is 28% of its date (25.76 of ≈92), unrounded, pair 6 apart.
    // The exact size lands once the plot width is measured, so wait for it.
    await waitFor(() => {
      const box = (fill: string) =>
        [...canvasElement.querySelectorAll<SVGPathElement>(`path[fill="${fill}"]`)].map((segment) =>
          segment.getBBox(),
        );
      const field = box('var(--ak-viz-seq-teal-1)');
      const common = box('var(--ak-viz-seq-gold-1)');
      expect(field).toHaveLength(7);
      const pitch = (field[6].x - field[0].x) / 6;
      expect(field[0].width).toBeCloseTo(pitch * 0.28, 2);
      expect(common[0].x - (field[0].x + field[0].width)).toBeCloseTo(6, 2);
    });
  },
};

export const LongPeriod: Story = {
  args: { data: TWO_WEEKS },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('region', { name: '처치 · 채집 진행 현황, 가로로 스크롤' }),
    ).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Dashboard card (Figma 1043:14755): one legend group per line, each led by its head.
export const TitledLegend: Story = {
  args: { legend: 'titled', plotHeight: 202 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-14755` } },
  play: async ({ canvas }) => {
    const head = canvas.getByText('왼쪽 막대 · 몬스터 처치');
    await expect(getComputedStyle(head).fontSize).toBe('13px');
    await expect(getComputedStyle(head).fontWeight).toBe('700');
    await expect(head.getBoundingClientRect().width).toBe(140);
    const second = canvas.getByText('오른쪽 막대 · 재료 채집');
    // Groups 8 apart, one per line (20 tall rows).
    await expect(
      second.parentElement!.getBoundingClientRect().top -
        head.parentElement!.getBoundingClientRect().bottom,
    ).toBe(8);
  },
};

// Clicking a date hands it to the card, which opens the per-bin counts dialog (Figma note).
export const SelectDate: Story = {
  args: { onSelectDate: fn() },
  play: async ({ args, canvasElement, userEvent }) => {
    const plot = canvasElement.querySelector('.recharts-wrapper');
    const firstBar = canvasElement.querySelector('.recharts-bar-rectangle .recharts-rectangle');
    if (!plot || !firstBar) throw new Error('chart not rendered');
    const bar = firstBar.getBoundingClientRect();
    fireEvent.mouseMove(plot, { clientX: bar.right, clientY: bar.top + 2 });
    fireEvent.click(plot, { clientX: bar.right, clientY: bar.top + 2 });
    await waitFor(() => expect(args.onSelectDate).toHaveBeenCalledWith('11/23'));
    // Keyboard: each date has a (screen-reader) button; Enter opens it.
    const button = within(canvasElement).getByRole('button', { name: '11/25 처치 · 채집 횟수' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelectDate).toHaveBeenLastCalledWith('11/25');
  },
};

// Keyboard/initial tooltip on 11/25: both columns' bins and totals.
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('처치 합계')).toBeInTheDocument();
    await expect(await canvas.findByText('4,883회')).toBeInTheDocument();
  },
};

// Hover follows the pointer (issue #91): 12 right of it, flipped left at the right edge, never
// taking the pointer; each stack's bins then its total.
export const TooltipFollowsPointer: Story = {
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, svg, { fx: 0.2, fy: 0.6 });
    await expectPointerTooltip(canvasElement, svg, { fx: 0.97, fy: 0.6, side: 'left' });
  },
};

/**
 * The tooltip stays in the chart box (a bar chart: no guide), and
 * nothing clips it. This one (12 rows, 380 tall) is taller than the whole chart, so it keeps its
 * top at the chart's top and runs past the bottom, unclipped.
 */
async function expectTooltipInChart(canvasElement: HTMLElement) {
  await waitFor(() => {
    const probe = probeTooltip(canvasElement);
    if (!probe) throw new Error('tooltip not found');
    const { tooltip, chart, clippedBy } = probe;
    expect(clippedBy).toBeNull();
    expect(tooltip.left).toBeGreaterThanOrEqual(chart.left);
    expect(tooltip.right).toBeLessThanOrEqual(chart.right);
    expect(tooltip.top).toBeGreaterThanOrEqual(chart.top);
    if (tooltip.height <= chart.height) expect(tooltip.bottom).toBeLessThanOrEqual(chart.bottom);
    else expect(tooltip.top).toBe(chart.top);
    expect(canvasElement.querySelector('.recharts-tooltip-cursor')).toBeNull();
  });
}

// Hover held on 11/21 of a long, large-count period (the main screen case).
export const TooltipLargeValues: Story = {
  args: { data: LARGE, defaultTooltipIndex: 4 },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('처치 합계')).toBeInTheDocument();
    await expect(await canvas.findByText('20,000')).toBeInTheDocument();
    // Five-digit labels widen the 48 label column instead of running past the svg's left edge.
    await waitFor(() => {
      const probe = probeYTicks(canvasElement);
      expect(probe?.ticks.map((tick) => tick.text)).toEqual(['0', '10,000', '20,000']);
      probe?.ticks.forEach((tick) => expect(tick.box.left).toBeGreaterThanOrEqual(probe.svg.left));
    });
    await expectTooltipInChart(canvasElement);
    // Mouse hover on the first date: the tooltip follows the pointer (12 right of it, issue #91)
    // on that date, not beside the next one, and stays in the box.
    const plot = canvasElement.querySelector('.recharts-wrapper');
    const firstBar = canvasElement.querySelector('.recharts-bar-rectangle .recharts-rectangle');
    if (!plot || !firstBar) throw new Error('chart not rendered');
    const bar = firstBar.getBoundingClientRect();
    fireEvent.pointerMove(plot, { clientX: bar.right, clientY: bar.top - 1 });
    fireEvent.mouseMove(plot, { clientX: bar.right, clientY: bar.top - 1 });
    await expect(await canvas.findByText('11/17', { selector: 'p' })).toBeInTheDocument();
    await expectTooltipInChart(canvasElement);
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      expect(Math.abs((probe?.tooltip.left ?? 0) - bar.right - 12)).toBeLessThanOrEqual(0.5);
    });
  },
};

// ---------- 대시보드 카드 툴팁 (Figma Hover · 11/23 1045:15933, issue #101) ----------

/** `days` dates ending 11/29, the week's values repeated. */
const daysOf = (days: number): GroupedStackDatum[] =>
  Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.UTC(2026, 10, 29 - (days - 1 - i)));
    return {
      date: `${String(date.getUTCMonth() + 1).padStart(2, '0')}/${String(date.getUTCDate()).padStart(2, '0')}`,
      values: WEEK[i % WEEK.length].values,
    };
  });

/** Sum of a stack's bins, as the tooltip writes it ("4,708회"). */
const totalOf = (datum: GroupedStackDatum, key: string) =>
  `${(datum.values[key] ?? []).reduce((sum, value) => sum + value, 0).toLocaleString('ko-KR')}회`;

/** The open tooltip box, its card and the first element between them that clips. */
function openTooltip(canvasElement: HTMLElement) {
  const layer = canvasElement.querySelector('[data-slot="chart-tooltip-layer"]');
  const box = layer?.querySelector<HTMLElement>('[data-slot="chart-tooltip"]');
  const card = layer?.parentElement;
  if (!box || !card) return null;
  let clippedBy: Element | null = null;
  for (let el = box.parentElement; el && el !== card; el = el.parentElement) {
    if (getComputedStyle(el).overflowX !== 'visible') clippedBy = el;
  }
  return { box, card, clippedBy };
}

/** Middle of a date's column: the center of its x label. */
function columnMiddle(canvasElement: HTMLElement, date: string) {
  const label = [...canvasElement.querySelectorAll('svg.recharts-surface text')].find(
    (text) => text.textContent === date,
  );
  if (!label) throw new Error(`${date} label not found`);
  const box = label.getBoundingClientRect();
  return box.left + box.width / 2;
}

/**
 * Points at a date's column and checks the card tooltip: "MM/DD 처치 · 채집" with the two totals,
 * the box 8 right of the column's middle (Column right) or 8 left of it (Column left), its top at
 * the plot top (the top grid line), inside the card, unclipped, pointer-events none.
 */
async function expectColumnTooltip(
  canvasElement: HTMLElement,
  datum: GroupedStackDatum,
  side: 'right' | 'left',
) {
  const svg = canvasElement.querySelector('svg.recharts-surface');
  if (!svg) throw new Error('chart not rendered');
  const middle = columnMiddle(canvasElement, datum.date);
  const plot = svg.getBoundingClientRect();
  fireEvent.pointerMove(svg, { clientX: middle, clientY: plot.top + plot.height / 2 });
  fireEvent.mouseMove(svg, { clientX: middle, clientY: plot.top + plot.height / 2 });
  await waitFor(() => {
    const open = openTooltip(canvasElement);
    if (!open) throw new Error('tooltip not open');
    const { box, card, clippedBy } = open;
    expect(box.querySelector('p')?.textContent).toBe(`${datum.date} 처치 · 채집`);
    const rows = [...box.querySelectorAll('[data-slot="chart-tooltip-row"]')];
    expect(
      rows.map((row) => row.querySelector('[data-slot="chart-tooltip-label"]')?.textContent),
    ).toEqual(['몬스터 처치', '재료 채집']);
    expect(rows.map((row) => row.lastElementChild?.textContent)).toEqual([
      totalOf(datum, 'kill'),
      totalOf(datum, 'gather'),
    ]);
    const b = box.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const now = columnMiddle(canvasElement, datum.date);
    if (side === 'right') expect(b.left - now).toBeCloseTo(8, 0);
    else expect(now - b.right).toBeCloseTo(8, 0);
    const gridTop = Math.min(
      ...[...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(
        (line) => line.getBoundingClientRect().top,
      ),
    );
    expect(Math.abs(b.top - gridTop)).toBeLessThanOrEqual(1);
    expect(b.left).toBeGreaterThanOrEqual(c.left - 0.5);
    expect(b.right).toBeLessThanOrEqual(c.right + 0.5);
    expect(clippedBy).toBeNull();
    expect(getComputedStyle(box).pointerEvents).toBe('none');
  });
}

/** The card on the 1512 screen: its chart box is 570 wide (Tailwind w-142.5). */
const cardFrame: Story['decorators'] = [
  (Story) => (
    <div className="w-142.5">
      <Story />
    </div>
  ),
];

const CARD_ARGS = { tooltip: 'totals', legend: 'titled', plotHeight: 202 } as const;

// 7 days (no scroll): Column right in the middle, Column left on the last date.
export const CardTooltip7Days: Story = {
  args: { ...CARD_ARGS, data: daysOf(7) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(7);
    await expectColumnTooltip(canvasElement, data[0], 'right');
    await expectColumnTooltip(canvasElement, data[3], 'right');
    await expectColumnTooltip(canvasElement, data[6], 'left');
  },
};

/** Scroll the region, then check the active column's tooltip followed it. */
async function expectAfterScroll(canvasElement: HTMLElement, datum: GroupedStackDatum) {
  const region = canvasElement.querySelector<HTMLElement>('[role="region"]');
  if (!region) throw new Error('scroll region not found');
  await expectColumnTooltip(canvasElement, datum, 'right');
  const before = columnMiddle(canvasElement, datum.date);
  region.scrollLeft = 120;
  region.dispatchEvent(new Event('scroll'));
  await waitFor(() => {
    const open = openTooltip(canvasElement);
    const b = open?.box.getBoundingClientRect();
    const now = columnMiddle(canvasElement, datum.date);
    expect(now).toBeLessThan(before);
    expect((b?.left ?? 0) - now).toBeCloseTo(8, 0);
  });
}

// 12 days (the default pair): the region scrolls; the tooltip leaves the region (not clipped),
// follows its column after a scroll and flips at the card's right edge, not the chart's end.
export const CardTooltip12Days: Story = {
  args: { ...CARD_ARGS, data: daysOf(12) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(12);
    await expectAfterScroll(canvasElement, data[2]);
    // The last date visible at the card's right edge flips left.
    const region = canvasElement.querySelector<HTMLElement>('[role="region"]');
    if (!region) throw new Error('scroll region not found');
    region.scrollLeft = region.scrollWidth;
    region.dispatchEvent(new Event('scroll'));
    await expectColumnTooltip(canvasElement, data[11], 'left');
  },
};

// 49 days: the same rules far into a long scroll.
export const CardTooltip49Days: Story = {
  args: { ...CARD_ARGS, data: daysOf(49) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(49);
    await expectAfterScroll(canvasElement, data[1]);
    const region = canvasElement.querySelector<HTMLElement>('[role="region"]');
    if (!region) throw new Error('scroll region not found');
    region.scrollLeft = 92 * 20;
    region.dispatchEvent(new Event('scroll'));
    await expectColumnTooltip(canvasElement, data[22], 'right');
    region.scrollLeft = region.scrollWidth;
    region.dispatchEvent(new Event('scroll'));
    await expectColumnTooltip(canvasElement, data[48], 'left');
  },
};
