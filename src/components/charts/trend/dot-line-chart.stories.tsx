import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';

import { probeTooltip } from '../parts/chart-probes';
import { DotLineChart, type StageRateDatum } from './dot-line-chart';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 326:1120 example: value = count / total (43/337 = 12.8%).
const STAGES: StageRateDatum[] = [
  { stage: '2단계', count: 43, total: 337 },
  { stage: '3단계', count: 24, total: 198 },
  { stage: '4단계', count: 17, total: 152 },
  { stage: '5단계', count: 32, total: 169 },
];

// 1단계 with only 12 runs: hollow marker and the segment to it in viz/low-sample.
const WITH_LOW_SAMPLE: StageRateDatum[] = [{ stage: '1단계', count: 2, total: 12 }, ...STAGES];

const meta = {
  title: 'Charts/추이/점 선 그래프(값 라벨)',
  component: DotLineChart,
  args: {
    label: '단계별 사망 경험 비율',
    data: STAGES,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}326-1120` },
  },
  decorators: [
    (Story) => (
      <div className="w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DotLineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('18.9%')).toBeInTheDocument();
    await expect(await canvas.findByText('43/337명')).toBeInTheDocument();
    await expect(await canvas.findByText('25%')).toBeInTheDocument();
    // Points sit in the middle of equal stage bands (Figma 124 for the first at 700 wide),
    // not at the plot edge (48).
    await expect(Number(canvas.getByText('2단계').getAttribute('x'))).toBeGreaterThan(100);
  },
};

// A stage under 30 runs (issue #12 rule; no Figma variant).
export const LowSample: Story = {
  args: { data: WITH_LOW_SAMPLE },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('2/12명')).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('표시할 데이터가 없습니다.')).toBeInTheDocument();
  },
};

export const Tooltip: Story = {
  args: { defaultTooltipIndex: 3 },
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('18.9% · 32/169명')).toBeInTheDocument();
    // The tooltip stays inside the chart box, unclipped.
    await waitFor(() => {
      const probe = probeTooltip(canvasElement);
      if (!probe) throw new Error('tooltip not found');
      expect(probe.clippedBy).toBeNull();
      expect(probe.tooltip.left).toBeGreaterThanOrEqual(probe.chart.left);
      expect(probe.tooltip.right).toBeLessThanOrEqual(probe.chart.right);
      expect(probe.tooltip.top).toBeGreaterThanOrEqual(probe.chart.top);
      expect(probe.tooltip.bottom).toBeLessThanOrEqual(probe.chart.bottom);
    });
  },
};
