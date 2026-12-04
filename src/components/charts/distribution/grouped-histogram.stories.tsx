import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { GroupedHistogram, type HistogramBin, type HistogramGroup } from './grouped-histogram';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Fixed example values drawn in Figma 326:1585 (unlabelled bins read off the bar heights).
const BINS: HistogramBin[] = [
  { bin: '1초 미만', kill: 15, unresolved: 70 },
  { bin: '1–2초', kill: 34, unresolved: 13 },
  { bin: '2–3초', kill: 22, unresolved: 3.1 },
  { bin: '3–5초', kill: 16, unresolved: 6 },
  { bin: '5–10초', kill: 9.6, unresolved: 3.5 },
  { bin: '10–20초', kill: 1.9, unresolved: 2.8 },
  { bin: '20–30초', kill: 0.6, unresolved: 0.7 },
  { bin: '30–60초', kill: 0.3, unresolved: 1.5 },
];

const GROUPS: HistogramGroup[] = [
  {
    key: 'kill',
    label: '처치',
    color: DATAVIZ.outcome.kill,
    count: 13270,
    share: 94.3,
    median: 2.1,
  },
  {
    key: 'unresolved',
    label: '미처치',
    color: DATAVIZ.outcome.unresolved,
    count: 795,
    share: 5.7,
    median: 0.4,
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
    await expect(await canvas.findByText('처치 13,270회 · 94.3% · 중앙 2.1초')).toBeInTheDocument();
    await expect(await canvas.findByText('미처치 795회 · 5.7% · 중앙 0.4초')).toBeInTheDocument();
    // Figma axis 0–80% (ticks 40 · 80) and labels from 3% up (3.1%), none under it.
    await expect(await canvas.findByText('80%')).toBeInTheDocument();
    const label = await canvas.findByText('70%');
    // Measuring the y labels must not redraw the bars: the found label node stays in place
    // (a needless axis re-render replaced it, and CI lost it between find and expect).
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    await expect(label).toBeInTheDocument();
    await expect(await canvas.findByText('3.1%')).toBeInTheDocument();
    await expect(canvas.queryByText('1.9%')).toBeNull();
    const bars = (fill: string) =>
      canvasElement.querySelectorAll(`path.recharts-rectangle[fill="${fill}"]`);
    await expect(bars('var(--ak-viz-outcome-kill)')).toHaveLength(8);
    await expect(bars('var(--ak-viz-outcome-unresolved)')).toHaveLength(8);
    // Figma bar width 26.08 (32% of the bin at 700 wide).
    const [first] = bars('var(--ak-viz-outcome-kill)');
    await expect(first.getBoundingClientRect().width).toBeCloseTo(26.08, 2);
  },
};

// Boundary (not a Figma variant): a group under 30 encounters is drawn in viz/low-sample.
export const LowSampleGroup: Story = {
  args: {
    groups: [GROUPS[0], { ...GROUPS[1], count: 21, share: 0.2 }],
  },
  play: async ({ canvasElement }) => {
    const lowSample = canvasElement.querySelectorAll(
      'path.recharts-rectangle[fill="var(--ak-viz-low-sample)"]',
    );
    await expect(lowSample).toHaveLength(8);
  },
};

// Boundary: no data.
export const Empty: Story = {
  args: { bins: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};
