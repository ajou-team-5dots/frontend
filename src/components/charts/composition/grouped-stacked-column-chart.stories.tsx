import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, fn, waitFor, within } from 'storybook/test';

import { probeTooltip, probeYTicks } from '../parts/chart-probes';
import {
  columnHiddenCheck,
  columnKeyboardCheck,
  columnTooltipCheck,
  pointerTooltipCheck,
  scrollChart,
  tooltipBox,
} from '../parts/tooltip-play';
import { GroupedStackedColumnChart } from './grouped-stacked-column-chart';
import type { GroupedStackDatum } from './grouped-stacked-column-stacks';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });
const expectColumnTooltip = columnTooltipCheck({ expect, waitFor, fireEvent });
const expectHiddenOffscreen = columnHiddenCheck({ expect, waitFor });
const expectKeyboardSteps = columnKeyboardCheck({ expect, waitFor, fireEvent });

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

/**
 * Middle of the i-th date's column pair on screen, read off the bars: from the kill column's left
 * (its seq-teal-1 bottom segment) to the gather column's right (seq-gold-1).
 */
function pairMiddle(canvasElement: HTMLElement, index: number) {
  const bar = (fill: string) =>
    canvasElement.querySelectorAll(`path[fill="var(--ak-viz-${fill})"]`)[index];
  const kill = bar('seq-teal-1')?.getBoundingClientRect();
  const gather = bar('seq-gold-1')?.getBoundingClientRect();
  if (!kill || !gather) throw new Error(`bars ${index} not found`);
  return (kill.left + gather.right) / 2;
}

/**
 * The card tooltip on the i-th date: "MM/DD 처치 · 채집" with the two totals, pinned to the column
 * pair (8 right of its middle, or left at the card's right edge), top on the top grid line.
 */
const expectCardTooltip = (
  canvasElement: HTMLElement,
  data: readonly GroupedStackDatum[],
  index: number,
  side: 'right' | 'left' = 'right',
) => {
  const datum = data[index];
  return expectColumnTooltip(canvasElement, {
    date: datum.date,
    side,
    title: `${datum.date} 처치 · 채집`,
    rows: ['몬스터 처치', '재료 채집'],
    values: [totalOf(datum, 'kill'), totalOf(datum, 'gather')],
    middle: () => pairMiddle(canvasElement, index),
  });
};

/** Checks a date, scrolls 120 and checks it moved with its column. */
async function expectAfterScroll(
  canvasElement: HTMLElement,
  data: readonly GroupedStackDatum[],
  index: number,
) {
  await expectCardTooltip(canvasElement, data, index);
  const before = pairMiddle(canvasElement, index);
  scrollChart(canvasElement, 120);
  await waitFor(() => expect(pairMiddle(canvasElement, index)).toBeLessThan(before));
  await expectCardTooltip(canvasElement, data, index);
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
    await expectCardTooltip(canvasElement, data, 0);
    await expectCardTooltip(canvasElement, data, 3);
    await expectCardTooltip(canvasElement, data, 6, 'left');
  },
};

// 12 days (the default pair): the region scrolls; the tooltip leaves the region (not clipped),
// follows its column after a scroll and flips at the card's right edge, not the chart's end.
export const CardTooltip12Days: Story = {
  args: { ...CARD_ARGS, data: daysOf(12) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(12);
    await expectAfterScroll(canvasElement, data, 2);
    scrollChart(canvasElement, 99999);
    await expectCardTooltip(canvasElement, data, 11, 'left');
  },
};

// 49 days: the same rules far into a long scroll.
export const CardTooltip49Days: Story = {
  args: { ...CARD_ARGS, data: daysOf(49) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(49);
    await expectAfterScroll(canvasElement, data, 1);
    scrollChart(canvasElement, 92 * 20);
    await expectCardTooltip(canvasElement, data, 22);
    scrollChart(canvasElement, 99999);
    await expectCardTooltip(canvasElement, data, 48, 'left');
  },
};

// A still pointer while the plot scrolls: the hovered date leaves the view and the box hides.
export const CardTooltipHiddenOffscreen: Story = {
  args: { ...CARD_ARGS, data: daysOf(12) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    await expectCardTooltip(canvasElement, daysOf(12), 0);
    await expectHiddenOffscreen(canvasElement);
  },
};

// Keyboard: focus opens the first date, → walks every date, scrolling a hidden one into view.
export const CardTooltipKeyboard: Story = {
  args: { ...CARD_ARGS, data: daysOf(12) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(12);
    await expectKeyboardSteps(canvasElement, {
      titles: data.map((datum) => `${datum.date} 처치 · 채집`),
      middle: (index) => pairMiddle(canvasElement, index),
    });
  },
};

// The page moves the plot without a render (a scrolling plot has a fixed width): a page scroll
// under a still pointer hides the box until the pointer moves (as the pointer rule does), and a
// resize places a keyboard-opened box again, here flipping it left in a narrower card.
export const CardTooltipPageShift: Story = {
  args: { ...CARD_ARGS, data: daysOf(12) },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    const data = daysOf(12);
    const svg = canvasElement.querySelector<SVGSVGElement>('svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    const visibility = () => {
      const box = tooltipBox(canvasElement);
      return box && getComputedStyle(box).visibility;
    };
    await expectCardTooltip(canvasElement, data, 0);
    document.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(visibility()).toBe('hidden'));
    const plot = svg.getBoundingClientRect();
    fireEvent.pointerMove(svg, {
      clientX: pairMiddle(canvasElement, 0) + 2,
      clientY: plot.top + plot.height / 2,
    });
    await waitFor(() => expect(visibility()).toBe('visible'));

    // The pointer leaves; the keyboard goes to the third date: right of its column at 570.
    const wrapper = svg.closest('.recharts-wrapper') ?? svg;
    fireEvent.mouseOut(wrapper, { relatedTarget: document.body });
    fireEvent.mouseLeave(wrapper, { relatedTarget: document.body });
    fireEvent.pointerLeave(canvasElement.querySelector('[data-slot="chart"]') ?? svg);
    await expectKeyboardSteps(canvasElement, {
      titles: data.slice(0, 3).map((datum) => `${datum.date} 처치 · 채집`),
      middle: (index) => pairMiddle(canvasElement, index),
    });
    const frame = canvasElement.querySelector<HTMLElement>('.w-142\\.5');
    if (!frame) throw new Error('card frame not found');
    const middle = pairMiddle(canvasElement, 2);
    await waitFor(() => {
      const box = tooltipBox(canvasElement)?.getBoundingClientRect();
      expect((box?.left ?? 0) - middle).toBeCloseTo(8, 0);
    });
    // Narrower than the box's right edge: placed again on resize, it flips left.
    const right = tooltipBox(canvasElement)?.getBoundingClientRect().right ?? 0;
    frame.style.width = `${right - frame.getBoundingClientRect().left - 40}px`;
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => {
      const box = tooltipBox(canvasElement)?.getBoundingClientRect();
      expect(middle - (box?.right ?? 0)).toBeCloseTo(8, 0);
      expect(visibility()).toBe('visible');
    });
  },
};

// More counts than bins (a fifth gathering grade the stack does not draw): the totals add up
// only the drawn bins, as the bars and the read-out sentence do.
export const CardTooltipExtraValues: Story = {
  args: {
    ...CARD_ARGS,
    data: daysOf(7).map((datum) => ({
      ...datum,
      values: { kill: [...datum.values.kill, 9000], gather: [...datum.values.gather, 9000] },
    })),
  },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    await expectCardTooltip(canvasElement, daysOf(7), 2);
  },
};

// Opened without a pointer (defaultTooltipIndex, as on first focus): the same pinned place.
export const CardTooltipDefaultIndex: Story = {
  args: { ...CARD_ARGS, data: daysOf(7), defaultTooltipIndex: 2 },
  decorators: cardFrame,
  parameters: { design: { type: 'figma', url: `${FIGMA}1045-15933` } },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const box = tooltipBox(canvasElement);
      expect(box?.querySelector('p')?.textContent).toBe(`${daysOf(7)[2].date} 처치 · 채집`);
      const b = box?.getBoundingClientRect();
      expect(Math.abs((b?.left ?? 0) - pairMiddle(canvasElement, 2) - 8)).toBeLessThanOrEqual(0.5);
      const gridTop =
        Math.min(
          ...[...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(
            (line) => line.getBoundingClientRect().top,
          ),
        ) - 0.5;
      expect(Math.abs((b?.top ?? 0) - gridTop)).toBeLessThanOrEqual(0.5);
      expect(box && getComputedStyle(box).visibility).toBe('visible');
    });
  },
};
