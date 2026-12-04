import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeBandCursor, probeTooltip, probeYTicks } from '../parts/chart-probes';
import { BarLineChart, type BarLineDatum } from './bar-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1049 draws 30 bars but labels 10/12–11/16 (36 days); here 30 values get 30 dates
// (10/18–11/16) so the data and the axis agree (issue #12 decision).
const DATES = [
  ...Array.from({ length: 14 }, (_, i) => `10/${String(18 + i)}`),
  ...Array.from({ length: 16 }, (_, i) => `11/${String(1 + i).padStart(2, '0')}`),
];
const COUNTS = [
  300, 612, 1161, 817, 772, 519, 441, 888, 683, 518, 892, 779, 608, 312, 198, 63, 273, 83, 290, 276,
  232, 288, 100, 288, 300, 164, 208, 288, 144, 60,
];
const RATES = [
  3.08, 2.28, 3.0, 3.12, 1.65, 1.91, 1.71, 1.98, 1.54, 1.93, 0.45, 0.36, 0.52, 0.34, 0.5, 0.4, 0.44,
  0.47, 0.38, 0.29, 0.53, 0.37, 0.52, 0.5, 0.53, 0.36, 0.29, 0.53, 0.55, 0.48,
];
const DATA: BarLineDatum[] = DATES.map((date, i) => ({ date, count: COUNTS[i], rate: RATES[i] }));

// Patch lines at the 3rd, 5th and 12th bars, as in Figma.
const PATCHES = [{ date: '10/20' }, { date: '10/22' }, { date: '10/29' }];

// A 3-day query padded to 7 days; the last days include one with fewer than 30 encounters.
const WEEK: BarLineDatum[] = [
  { date: '11/10', count: 288, rate: 0.5 },
  { date: '11/11', count: 300, rate: 0.53 },
  { date: '11/12', count: 164, rate: 0.36 },
  { date: '11/13', count: 208, rate: 0.29 },
  { date: '11/14', count: 288, rate: 0.53 },
  { date: '11/15', count: 24, rate: 0.55 },
  { date: '11/16', count: 60, rate: 0.48 },
];

const meta = {
  title: 'Charts/추이/막대 + 선 복합(이중 축)',
  component: BarLineChart,
  args: {
    label: '교전 수와 플레이어 사망 비율',
    data: DATA,
    patches: PATCHES,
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
    // Figma 326:1049: each bar is 60% of its date (12.24 of a 20.4 pitch), unrounded. The exact
    // size lands once the plot width is measured, so wait for it.
    await waitFor(() => {
      const bars = [
        ...canvasElement.querySelectorAll<SVGPathElement>('path.recharts-rectangle'),
      ].map((bar) => bar.getBBox());
      expect(bars).toHaveLength(30);
      expect(bars[0].width).toBeCloseTo(((bars[29].x - bars[0].x) / 29) * 0.6, 2);
    });
    await expect(canvas.getByText('교전 수 · 왼쪽 축')).toBeInTheDocument();
    // Left 0–1,500 and right 0–6% in 3 steps, sharing one grid.
    await expect(await canvas.findByText('1,500')).toBeInTheDocument();
    await expect(await canvas.findByText('6%')).toBeInTheDocument();
  },
};

export const PatchesHidden: Story = {
  args: { showPatches: false },
};

// Under 7 days queried: padded to 7, queried days banded; 11/15 has under 30 encounters.
export const ShortPeriodLowSample: Story = {
  args: {
    data: WEEK,
    patches: [{ date: '11/12' }],
    highlight: { from: '11/14', to: '11/16' },
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

export const Tooltip: Story = {
  args: { defaultTooltipIndex: 2 },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('1,161회')).toBeInTheDocument();
    await expect(await canvas.findByText('3%')).toBeInTheDocument();
    // The hovered bar stays visible: the band cursor is drawn before (under) it.
    await waitFor(() => {
      const probe = probeBandCursor(canvasElement);
      expect(probe?.barsInBand).toHaveLength(1);
      expect(probe?.barsUnderCursor).toBe(0);
    });
    // The tooltip stays inside the chart box, unclipped.
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      expect(probe.tooltip.top).toBeGreaterThanOrEqual(probe.chart.top);
      expect(probe.tooltip.bottom).toBeLessThanOrEqual(probe.chart.bottom);
      // Beside the hovered band, not over its bar.
      const band = probe.band ?? probe.tooltip;
      expect(probe.tooltip.right <= band.left || probe.tooltip.left >= band.right).toBe(true);
    });
  },
};

// Five-digit counts (not a Figma variant): the left label column widens past 48 so the top
// label stays inside the chart; the right (rate) labels stay inside on their side.
export const LargeCounts: Story = {
  args: { data: DATA.map((datum) => ({ ...datum, count: datum.count * 20 })) },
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
