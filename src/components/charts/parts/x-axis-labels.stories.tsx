import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Bar, BarChart } from 'recharts';
import { expect } from 'storybook/test';

import { DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartXAxisLabels } from './x-axis-labels';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Seven days as in Figma ("11/10"–"11/16"). recharts lays out the axis only when a series uses
// it, so an invisible bar carries the data.
const DATA = ['11/10', '11/11', '11/12', '11/13', '11/14', '11/15', '11/16'].map((day) => ({
  day,
  v: 0,
}));

// Single Figma component (no variants). Figma frame 560×20; the axis row here is 26 tall
// (8 gap + AK/Caption 18) because the gap below the axis line belongs to the axis.
const meta = {
  title: 'ChartParts/X Axis Labels',
  component: ChartXAxisLabels,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1182` },
  },
  args: { dataKey: 'day' },
  decorators: [
    (Story) => (
      <div className="w-140">
        <ChartContainer config={DUNGEON_SERIES} label="날짜 축">
          <BarChart
            responsive
            width="100%"
            height={26}
            data={DATA}
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          >
            <Story />
            <Bar dataKey="v" fill="none" {...NO_ANIMATION} />
          </BarChart>
        </ChartContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof ChartXAxisLabels>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('11/10')).toBeInTheDocument();
    const label = await canvas.findByText('11/11');
    // Figma draws chart numbers with proportional figures: "11/11" is 28 wide in 327:1182.
    await expect(getComputedStyle(label).fontVariantNumeric).toBe('normal');
    await expect(label.getBoundingClientRect().width).toBeCloseTo(28, 0);
  },
};
