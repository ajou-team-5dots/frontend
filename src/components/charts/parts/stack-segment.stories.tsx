import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { ACTIVITY_SERIES } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartStackSegment } from './stack-segment';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const DATA = [{ row: '숲', share: 63 }];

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
    await expect(await canvas.findByText('63%')).toHaveClass('fill-ak-text-primary');
  },
};

export const Light: Story = {
  args: { fill: DATAVIZ.seqBlue[5] },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1138` } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('63%')).toHaveClass('fill-ak-text-on-action');
  },
};
