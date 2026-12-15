import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeTooltip, probeYTicks } from '../parts/chart-probes';
import { BarLineChart, type BarLineDatum } from './bar-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1049 example (read off the bars and points): 11/27 has 25 encounters (hollow point).
const WEEK: BarLineDatum[] = [
  { date: '11/23', count: 470, rate: 0.21 },
  { date: '11/24', count: 228, rate: 0.88 },
  { date: '11/25', count: 190, rate: 0.53 },
  { date: '11/26', count: 165, rate: 0 },
  { date: '11/27', count: 25, rate: 0 },
  { date: '11/28', count: 100, rate: 1 },
  { date: '11/29', count: 84, rate: 0 },
];

// 30 days (10/31–11/29), longer than the Figma week (not a Figma variant).
const COUNTS = [
  300, 612, 1161, 817, 772, 519, 441, 888, 683, 518, 892, 779, 608, 312, 198, 63, 273, 83, 290, 276,
  232, 288, 100, 288, 300, 164, 208, 288, 144, 60,
];
const RATES = [
  3.08, 2.28, 3.0, 3.12, 1.65, 1.91, 1.71, 1.98, 1.54, 1.93, 0.45, 0.36, 0.52, 0.34, 0.5, 0.4, 0.44,
  0.47, 0.38, 0.29, 0.53, 0.37, 0.52, 0.5, 0.53, 0.36, 0.29, 0.53, 0.55, 0.48,
];
const MONTH: BarLineDatum[] = COUNTS.map((count, i) => ({
  date: i === 0 ? '10/31' : `11/${String(i).padStart(2, '0')}`,
  count,
  rate: RATES[i],
}));

const meta = {
  title: 'Charts/추이/막대 + 선 복합(이중 축)',
  component: BarLineChart,
  args: {
    label: '교전 수와 플레이어 사망 비율',
    data: WEEK,
    // Figma axes: 0 · 300 · 600 and 0.00 · 0.50 · 1.00.
    countMax: 600,
    rateMax: 1,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1049` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BarLineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    // Figma 326:1049: bars 24 wide, one per date, in the query period color (12-15 colors).
    await waitFor(() => {
      const bars = [...canvasElement.querySelectorAll<SVGPathElement>('path.recharts-rectangle')];
      expect(bars).toHaveLength(7);
      expect(bars[0].getBBox().width).toBe(24);
      expect(bars[0]).toHaveAttribute('fill', 'var(--ak-viz-period-current)');
    });
    await expect(canvas.getByText('교전 수 · 왼쪽 축')).toBeInTheDocument();
    await expect(canvas.getByText('100교전당 사망 · 오른쪽 축')).toBeInTheDocument();
    // Left 0 · 300 · 600 and right 0.00 · 0.50 · 1.00 (no %), sharing one grid.
    await expect(await canvas.findByText('600')).toBeInTheDocument();
    await expect(await canvas.findByText('0.50')).toBeInTheDocument();
    // Units over the axis tops, AK/Caption; the right one in the line color.
    const rateUnit = canvas.getByText('(100교전당)');
    await expect(getComputedStyle(rateUnit).fontSize).toBe('13px');
    await expect(getComputedStyle(rateUnit).color).toBe('rgb(124, 39, 103)');
    await expect(getComputedStyle(canvas.getByText('(회)')).color).toBe('rgb(69, 101, 101)');
    // All 7 dates labeled; a point every day, hollow on 11/27 (25 encounters).
    await expect(canvas.getByText('11/24')).toBeInTheDocument();
    const dots = [...canvasElement.querySelectorAll('.recharts-line-dots circle')];
    await expect(dots).toHaveLength(7);
    await expect(
      dots.filter((dot) => dot.getAttribute('fill') === 'var(--ak-bg-surface)'),
    ).toHaveLength(1);
    // The baseline is under the bars and the line (it paints first).
    const painted = [
      ...canvasElement.querySelectorAll('[data-chart-line="baseline"], .recharts-line-curve'),
    ];
    await expect(painted[0]).toHaveAttribute('data-chart-line', 'baseline');
  },
};

// Figma Patch on: dashed patch line and the "패치" legend item.
export const WithPatch: Story = {
  args: { patches: [{ date: '11/26' }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('패치')).toBeInTheDocument();
  },
};

export const PatchesHidden: Story = {
  args: { patches: [{ date: '11/26' }], showPatches: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('패치')).toBeNull();
  },
};

// A day without encounters: no bar height, no point, and the tooltip reads "–".
export const MissingRate: Story = {
  args: {
    data: WEEK.map((datum, i) => (i === 2 ? { ...datum, count: 0, rate: null } : datum)),
    defaultTooltipIndex: 2,
    lowSampleLabel: '표본 부족(그날 교전 30회 미만)',
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('–')).toBeInTheDocument();
    await expect(canvas.getByText('표본 부족(그날 교전 30회 미만)')).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll('.recharts-line-dots circle')).toHaveLength(6);
  },
};

// Under 7 days queried: padded to 7, queried days banded.
export const ShortPeriod: Story = {
  args: { highlight: { from: '11/27', to: '11/29' } },
};

// 30 days: bars narrow to 60% of a date, about 7 date labels.
export const LongPeriod: Story = {
  args: { data: MONTH, countMax: undefined, rateMax: undefined },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => {
      const bars = [...canvasElement.querySelectorAll<SVGPathElement>('path.recharts-rectangle')];
      expect(bars).toHaveLength(30);
      expect(bars[0].getBBox().width).toBeCloseTo(
        ((bars[29].getBBox().x - bars[0].getBBox().x) / 29) * 0.6,
        2,
      );
    });
    await expect(canvas.getByText('11/29')).toBeInTheDocument();
    await expect(await canvas.findByText('4.00')).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Hover Target Kind=Column with Show guide off (a bar chart): no guide, the Data tooltip 8 beside
// the hovered date's band (so it never covers the bar) with its top at the plot top.
export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  parameters: { design: { type: 'figma', url: `${FIGMA}1043-13815` } },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('190회')).toBeInTheDocument();
    await expect(await canvas.findByText('0.53')).toBeInTheDocument();
    await expect(canvasElement.querySelector('.recharts-tooltip-cursor')).toBeNull();
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      const bar = canvasElement.querySelectorAll('path.recharts-rectangle')[2];
      const box = bar.getBoundingClientRect();
      expect(probe.tooltip.left).toBeGreaterThan(box.right);
      const gridTop = Math.min(
        ...[...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(
          (line) => line.getBoundingClientRect().top,
        ),
      );
      expect(Math.abs(probe.tooltip.top - (gridTop - 0.5))).toBeLessThanOrEqual(0.5);
    });
  },
};

// Five-digit counts (not a Figma variant): the left label column widens past 48 so the top
// label stays inside the chart; the right (rate) labels stay inside on their side.
export const LargeCounts: Story = {
  args: {
    data: MONTH.map((datum) => ({ ...datum, count: datum.count * 20 })),
    countMax: undefined,
    rateMax: undefined,
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const probe = probeYTicks(canvasElement);
      if (!probe) throw new Error('chart not rendered');
      expect(probe.ticks.some(({ text }) => /^\d{2},\d{3}$/.test(text))).toBe(true);
      probe.ticks.forEach(({ box }) => {
        expect(box.left).toBeGreaterThanOrEqual(probe.svg.left);
        expect(box.right).toBeLessThanOrEqual(probe.svg.right);
      });
    });
  },
};
