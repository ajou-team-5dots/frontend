import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { GroupedHistogram, type HistogramBin, type HistogramGroup } from './grouped-histogram';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1585 (unlabelled bars read off their heights; bins
// without a bar are 0).
const BINS: HistogramBin[] = [
  { bin: '1초 미만', kill: 20, unresolved: 81 },
  { bin: '1–2초', kill: 46, unresolved: 13 },
  { bin: '2–3초', kill: 14, unresolved: 0 },
  { bin: '3–5초', kill: 9.4, unresolved: 1.9 },
  { bin: '5–10초', kill: 7.1, unresolved: 1.9 },
  { bin: '10–20초', kill: 2.5, unresolved: 0 },
  { bin: '20–30초', kill: 0.8, unresolved: 1.9 },
  { bin: '30–60초', kill: 0, unresolved: 0 },
  { bin: '60초 넘게', kill: 0, unresolved: 0 },
];

const GROUPS: HistogramGroup[] = [
  {
    key: 'kill',
    label: '처치',
    color: DATAVIZ.outcome.kill,
    count: 1210,
    share: 95.9,
    median: 1.4,
  },
  {
    key: 'unresolved',
    label: '미처치',
    color: DATAVIZ.outcome.unresolved,
    count: 52,
    share: 4.1,
    median: 0.3,
  },
];

// Single Figma component (no variants): one story for it, plus low-sample and empty boundaries.
const meta = {
  title: 'Charts/분포와 비교/묶은 히스토그램',
  component: GroupedHistogram,
  args: { label: '처치 여부별 교전 지속 시간', bins: BINS, groups: GROUPS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1585` },
  },
  decorators: [
    (Story) => (
      // Figma width 700; the plot stretches with the card in the app.
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GroupedHistogram>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('처치 1,210회 · 95.9% · 중앙 1.4초')).toBeInTheDocument();
    await expect(await canvas.findByText('미처치 52회 · 4.1% · 중앙 0.3초')).toBeInTheDocument();
    // Figma axis 0–100% with all three ticks labelled (0% · 50% · 100%).
    await expect(await canvas.findByText('0%')).toBeInTheDocument();
    await expect(await canvas.findByText('50%')).toBeInTheDocument();
    const label = await canvas.findByText('100%');
    // Measuring the y labels must not redraw the bars: the found label node stays in place
    // (a needless axis re-render replaced it, and CI lost it between find and expect).
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await expect(label).toBeInTheDocument();
    // Labels from 3% up: whole numbers from 10% ("46%"), one decimal under it ("9.4%").
    await expect(await canvas.findByText('46%')).toBeInTheDocument();
    await expect(await canvas.findByText('9.4%')).toBeInTheDocument();
    await expect(canvas.queryByText('2.5%')).toBeNull();
    const bars = (fill: string) =>
      canvasElement.querySelectorAll(`path.recharts-rectangle[fill="${fill}"]`);
    // Figma bar width 24 at 700 wide.
    const [first] = bars('var(--ak-viz-outcome-kill)');
    await expect(first.getBoundingClientRect().width).toBeCloseTo(24, 1);
  },
};

// Boundary (not a Figma variant): a group under 30 encounters is drawn in viz/low-sample.
export const LowSampleGroup: Story = {
  args: {
    groups: [GROUPS[0], { ...GROUPS[1], count: 21, share: 1.7 }],
  },
  play: async ({ canvasElement }) => {
    const lowSample = canvasElement.querySelectorAll(
      'path.recharts-rectangle[fill="var(--ak-viz-low-sample)"]',
    );
    // The five non-zero bars of the low-sample group.
    await expect(lowSample).toHaveLength(5);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { bins: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('조회 기간에 기록이 없습니다')).toBeInTheDocument();
  },
};

// Boundary: a group without encounters (every encounter killed) has no median: "중앙 –초", not
// "0.0초" (monster.js m910 fmt(null)).
export const GroupWithoutEncounters: Story = {
  args: {
    groups: [
      { ...GROUPS[0], count: 1262, share: 100 },
      { ...GROUPS[1], count: 0, share: 0, median: null },
    ],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/미처치 0회 · 0\.0% · 중앙 –초/)).toBeInTheDocument();
  },
};
