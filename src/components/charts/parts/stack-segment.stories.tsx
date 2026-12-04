import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { ACTIVITY_SERIES } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartStackSegment } from './stack-segment';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// share: the single segment of the variant stories. mixed/combat: the extra segments of
// ZeroLastSegment (63 + 37 + 0 = 100).
const DATA = [{ row: '숲', share: 63, mixed: 37, combat: 0 }];

// One story per Figma variant (Ink=Dark|Light). Figma frame 160×36: one segment filling a
// single-row horizontal bar chart. The fill is overridden per use, as in Figma.
const meta = {
  title: 'ChartParts/Stack Segment',
  component: ChartStackSegment,
  args: { dataKey: 'share', fill: DATAVIZ.activity.gather, showValue: true },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1140` },
  },
  decorators: [
    (Story) => (
      <ChartContainer config={ACTIVITY_SERIES} label="플레이 양상 비율" className="w-40">
        <BarChart
          responsive
          width="100%"
          height={36}
          data={DATA}
          layout="vertical"
          barCategoryGap={0}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey="row" hide />
          <Story />
        </BarChart>
      </ChartContainer>
    ),
  ],
} satisfies Meta<typeof ChartStackSegment>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dark: Story = {
  args: { fill: DATAVIZ.activity.gather },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1136` } },
  play: async ({ canvas }) => {
    const label = await canvas.findByText('63%');
    await expect(label).toHaveClass('fill-ak-text-primary');
    // Figma 327:1137: AK/Label/M-Strong, 15 Bold.
    await expect(getComputedStyle(label).fontSize).toBe('15px');
    await expect(getComputedStyle(label).fontWeight).toBe('700');
  },
};

export const Light: Story = {
  args: { fill: DATAVIZ.seqBlue[5] },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1138` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('63%')).toHaveClass('fill-ak-text-on-action');
  },
};

// Not a Figma variant: the sequential bar (326:1417) labels its segments in AK/Caption (13
// Regular) with the same inks, via labelText="caption".
export const CaptionLabel: Story = {
  args: { fill: DATAVIZ.seqBlue[1], labelText: 'caption' },
  parameters: { design: { type: 'figma', url: `${FIGMA}326-1417` } },
  play: async ({ canvas }) => {
    const label = await canvas.findByText('63%');
    await expect(label).toHaveClass('fill-ak-text-primary');
    await expect(getComputedStyle(label).fontSize).toBe('13px');
    await expect(getComputedStyle(label).fontWeight).toBe('400');
  },
};

// Not a Figma variant: a segment with fewer than 30 samples. Only the fill fades to
// opacity/low-sample (0.4); the label keeps full opacity.
export const LowSample: Story = {
  args: { fill: DATAVIZ.activity.gather, lowSample: true },
  play: async ({ canvas, canvasElement }) => {
    const label = await canvas.findByText('63%');
    const segment = canvasElement.querySelector('.recharts-bar-rectangle rect');
    if (!segment) throw new Error('segment not found');
    await expect(getComputedStyle(segment).opacity).toBe('0.4');
    await expect(getComputedStyle(label).opacity).toBe('1');
  },
};

// Not a Figma variant: a row whose last series is 0%. The empty segment draws nothing (no
// connector, no "0%" label); the label of the real last segment stays inside it.
export const ZeroLastSegment: Story = {
  render: (args) => (
    <>
      <ChartStackSegment {...args} />
      <ChartStackSegment dataKey="mixed" fill={DATAVIZ.activity.mixed} />
      <ChartStackSegment dataKey="combat" fill={DATAVIZ.activity.combat} />
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('37%')).toBeInTheDocument();
    await expect(canvas.queryByText('0%')).toBeNull();
    await expect(canvasElement.querySelectorAll('.recharts-bar-rectangle line')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('.recharts-bar-rectangle rect')).toHaveLength(2);
  },
};
