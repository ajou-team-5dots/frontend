import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { CHART_GEOMETRY, DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartReferenceLine } from './reference-line';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// recharts lays out the axes only when a series uses them, so an invisible line spans 0–100.
const DATA = [
  { i: 0, v: 0 },
  { i: 1, v: 100 },
];

// Single Figma component (no variants). Figma frame 320×20: the line takes the width left of
// the label, so the plot's right margin holds the 6 gap and the label.
const meta = {
  title: 'ChartParts/Reference Line',
  component: ChartReferenceLine,
  args: { y: 50, label: '전체 94.3%' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1145` },
  },
  decorators: [
    (Story) => (
      <ChartContainer config={DUNGEON_SERIES} label="기준선" className="w-80">
        <LineChart
          responsive
          width="100%"
          height={20}
          data={DATA}
          margin={{ top: 0, right: CHART_GEOMETRY.referenceLabelGap + 64, bottom: 0, left: 0 }}
        >
          <XAxis dataKey="i" hide />
          <YAxis hide domain={[0, 100]} />
          <Line dataKey="v" stroke="none" dot={false} activeDot={false} {...NO_ANIMATION} />
          <Story />
        </LineChart>
      </ChartContainer>
    ),
  ],
  play: async ({ canvas }) => {
    const label = await canvas.findByText('전체 94.3%');
    // 320 frame − (6 gap + 64 label room) = line ends at 250; the label starts 6 after it.
    await expect(Number(label.getAttribute('x'))).toBe(256);
  },
} satisfies Meta<typeof ChartReferenceLine>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
