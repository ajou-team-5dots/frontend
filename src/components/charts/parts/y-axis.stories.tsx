import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis } from 'recharts';
import { expect } from 'storybook/test';

import { CHART_GEOMETRY, DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartYAxis } from './y-axis';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// recharts only computes an axis that some series uses, so an invisible line spans 0–max.
const DATA = [
  { day: 'a', v: 0 },
  { day: 'b', v: 1 },
];

// One story per Figma variant (Ticks=3|5). Figma frame 480×200. The plot inset follows the
// document rule (top 8, right 8) rather than the component (top 4, right 0); bottom 8 keeps the 0 label inside.
const meta = {
  title: 'ChartParts/Y Axis',
  component: ChartYAxis,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1177` },
  },
  decorators: [
    (Story) => (
      <div className="w-120">
        <ChartContainer config={DUNGEON_SERIES} label="값 축">
          <LineChart
            responsive
            width="100%"
            height={200}
            data={DATA}
            margin={{ ...CHART_GEOMETRY.margin, bottom: 8 }}
          >
            <XAxis dataKey="day" hide />
            <Story />
            <Line dataKey="v" stroke="none" dot={false} activeDot={false} {...NO_ANIMATION} />
          </LineChart>
        </ChartContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof ChartYAxis>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Ticks3: Story = {
  args: { tickCount: 3, max: 100 },
  play: async ({ canvas }) => {
    await Promise.all(
      ['0', '50', '100'].map(async (label) =>
        expect(await canvas.findByText(label)).toBeInTheDocument(),
      ),
    );
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1159` } },
};

export const Ticks5: Story = {
  args: { tickCount: 5, max: 2000 },
  play: async ({ canvas }) => {
    await Promise.all(
      ['0', '500', '1,000', '1,500', '2,000'].map(async (label) =>
        expect(await canvas.findByText(label)).toBeInTheDocument(),
      ),
    );
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1166` } },
};
