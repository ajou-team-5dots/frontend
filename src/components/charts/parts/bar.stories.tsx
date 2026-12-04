import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { ChartBar } from './bar';
import { CHART_GEOMETRY, DUNGEON_SERIES } from './chart-config';
import { ChartContainer } from './chart-container';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const DATA = [{ name: '전체', rate: 94.3 }];

// One story per Figma variant (Type=Value|Muted|Low-sample|Death). Figma frame 40×160: the bar
// fills the plot under an 18 label + 4 gap, so the value axis tops out at the value here.
const meta = {
  title: 'ChartParts/Bar',
  component: ChartBar,
  args: {
    dataKey: 'rate',
    barType: 'value',
    showValue: true,
    formatValue: (value: number) => `${value}%`,
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-985` },
  },
  decorators: [
    (Story) => (
      <ChartContainer config={DUNGEON_SERIES} label="처치 비율" className="w-10">
        <BarChart
          responsive
          width="100%"
          height={160}
          data={DATA}
          barCategoryGap={0}
          margin={{
            top: 18 + CHART_GEOMETRY.barLabelGap,
            right: 0,
            bottom: 0,
            left: 0,
          }}
        >
          <XAxis dataKey="name" hide />
          <YAxis hide domain={[0, 'dataMax']} />
          <Story />
        </BarChart>
      </ChartContainer>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('94.3%')).toBeInTheDocument();
  },
} satisfies Meta<typeof ChartBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Value: Story = {
  args: { barType: 'value' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-973` } },
};

export const Muted: Story = {
  args: { barType: 'muted' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-976` } },
};

export const LowSample: Story = {
  args: { barType: 'low-sample' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-979` } },
};

export const Death: Story = {
  args: { barType: 'death' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-982` } },
};
