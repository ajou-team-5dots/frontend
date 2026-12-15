import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { pointerTooltipCheck } from '@/components/charts/parts/tooltip-play';

import { GroupedHistogram, type HistogramRow } from './grouped-histogram';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const expectPointerTooltip = pointerTooltipCheck({ expect, waitFor });

const BINS = [
  '1초 미만',
  '1–2초',
  '2–3초',
  '3–5초',
  '5–10초',
  '10–20초',
  '20–30초',
  '30–60초',
  '60초 초과',
];

// Figma 1451:11623 example values (labelled bars as written, the rest read off their heights
// on the 114 px 0–100% axis).
const ROWS: HistogramRow[] = [
  {
    key: 'killed',
    label: '처치',
    current: { count: 1210, median: 1.4, pct: [20, 46, 14, 9.4, 7.1, 2.6, 1, 0, 0] },
    compare: { count: 971, median: 1.7, pct: [15, 41, 19, 12, 8.9, 3.2, 0.9, 0, 0] },
  },
  {
    key: 'unkilled',
    label: '미처치',
    current: { count: 52, median: 0.3, pct: [81, 13, 0, 1.9, 1.9, 0, 1.9, 0, 0] },
    compare: { count: 65, median: 0.6, pct: [62, 20, 7.7, 4.6, 3.1, 1.5, 1.5, 0, 0] },
  },
];

/** Plot left (grid start) and the y labels' right end, relative to the chart's left (Figma 44 / 38). */
function axisEdges(root: Element) {
  const svg = root.querySelector('svg.recharts-surface');
  const grid = root.querySelector('[data-chart-line="grid"]');
  const label = root.querySelector(
    '.recharts-yAxis-tick-labels text, .recharts-cartesian-axis-tick text',
  );
  if (!svg || !grid || !label) throw new Error('axis parts not found');
  const { left } = svg.getBoundingClientRect();
  return {
    gridLeft: grid.getBoundingClientRect().left - left,
    labelRight: label.getBoundingClientRect().right - left,
  };
}

const meta = {
  title: 'Charts/기간 비교/히스토그램 두 줄',
  component: GroupedHistogram,
  args: { label: '처치 여부별 교전 지속 시간', bins: BINS, rows: ROWS, max: 100 },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1451-11623` },
  },
  decorators: [
    (Story) => (
      // Figma frame 789 wide; w-197 (788) is the nearest width.
      <div className="w-197">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupedHistogram>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Row line: name, A (Label/S-Strong teal), B (Caption compare-text), 12 apart, hugging.
    const a = canvas.getByText('A 1,210회 · 중앙값 1.4초');
    const b = canvas.getByText('B 971회 · 중앙값 1.7초');
    await expect(getComputedStyle(a).color).toBe('rgb(3, 121, 122)');
    await expect(getComputedStyle(a).fontWeight).toBe('700');
    await expect(getComputedStyle(b).color).toBe('rgb(109, 105, 100)');
    await expect(getComputedStyle(b).fontWeight).toBe('400');
    const name = canvas.getByText('처치');
    await expect(a.getBoundingClientRect().left - name.getBoundingClientRect().right).toBe(12);
    await expect(b.getBoundingClientRect().left - a.getBoundingClientRect().right).toBe(12);
    await expect(canvas.getByText('A 52회 · 중앙값 0.3초')).toBeInTheDocument();
    // Both rows share one 0–100% axis; bin names only under the last row.
    await expect(await canvas.findAllByText('100%')).toHaveLength(2);
    await expect(canvas.getAllByText('60초 초과')).toHaveLength(1);
    // Bars 28 wide, B 4 right of A; the 114 px plot.
    await waitFor(() => {
      const bars = [
        ...canvasElement.querySelectorAll<SVGRectElement>('[data-row="killed"] [data-part="bar"]'),
      ];
      const aBar = bars.find((bar) => bar.closest('[data-period="A"]'));
      const bBar = bars.find((bar) => bar.closest('[data-period="B"]'));
      if (!aBar || !bBar) throw new Error('bars not found');
      const aBox = aBar.getBBox();
      expect(aBox.width).toBeCloseTo(28, 0);
      expect(bBar.getBBox().x - 0.5 - (aBox.x + aBox.width)).toBeCloseTo(4, 5);
      // 1초 미만 A 20% of 114 px.
      expect(aBox.height).toBeCloseTo(22.8, 1);
    });
    // Labels from 3%: A bold teal, B regular compare-text; 2.6% (A 10–20초) has none.
    // Figma 1451:11623: plot from 44, y labels ending at 38, bins 83 apart.
    await waitFor(() => {
      const edges = axisEdges(canvasElement.querySelector('[data-row="killed"]') ?? canvasElement);
      expect(edges.gridLeft).toBeCloseTo(44, 0);
      expect(edges.labelRight).toBeCloseTo(38, 0);
    });
    const a46 = await canvas.findByText('46%');
    // Figma: the label's 18 box sits right on the bar (gap 0), so its middle is 9 above it.
    const killedA = [
      ...canvasElement.querySelectorAll<SVGRectElement>(
        '[data-row="killed"] [data-period="A"] > [data-part="bar"]',
      ),
    ].sort((p, q) => q.getBBox().height - p.getBBox().height)[0];
    await expect(Number(a46.getAttribute('y'))).toBeCloseTo(killedA.getBBox().y - 9, 5);
    await expect(a46).toHaveClass('fill-ak-viz-period-current');
    await expect(await canvas.findByText('41%')).toHaveClass('fill-ak-viz-period-compare-text');
    await expect(canvas.getByText('3.2%')).toBeInTheDocument();
    await expect(canvas.queryByText('2.6%')).toBeNull();
  },
};

// No B: A's bars and text only.
export const WithoutCompare: Story = {
  args: { rows: ROWS.map((row) => ({ ...row, compare: null })) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('A 1,210회 · 중앙값 1.4초')).toBeInTheDocument();
    await expect(canvas.queryByText(/^B /)).toBeNull();
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-period="A"]').length).toBeGreaterThan(0);
    });
    await expect(canvasElement.querySelector('[data-period="B"]')).toBeNull();
  },
};

// Fewer than 30 encounters in a group: its bars are hatched.
export const LowSample: Story = {
  args: {
    rows: [ROWS[0], { ...ROWS[1], current: { ...ROWS[1].current, count: 12 } }],
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement.querySelectorAll('[data-row="unkilled"] [data-period="A"][data-sample="low"]')
          .length,
      ).toBeGreaterThan(0);
    });
    await expect(canvasElement.querySelector('[data-row="killed"] [data-sample="low"]')).toBeNull();
  },
};

export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Hover follows the pointer (issue #91): 12 right of and above it, flipped left at the right
// edge, never taking the pointer; A then B.
export const TooltipFollowsPointer: Story = {
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector('[data-row="killed"] svg.recharts-surface');
    if (!svg) throw new Error('chart not rendered');
    await expectPointerTooltip(canvasElement, svg, {
      fx: 0.15,
      fy: 0.8,
      rows: ['처치 · 조회 A', '처치 · 비교 B'],
    });
    await expectPointerTooltip(canvasElement, svg, { fx: 0.95, fy: 0.8, side: 'left' });
  },
};
