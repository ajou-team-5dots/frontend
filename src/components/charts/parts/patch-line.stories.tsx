import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { CHART_GEOMETRY, DUNGEON_SERIES, NO_ANIMATION } from './chart-config';
import { ChartContainer } from './chart-container';
import { ChartPatchLine } from './patch-line';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// recharts lays out the axes only when a series uses them, so an invisible line spans x 0–1.
const DATA = [
  { x: 0, v: 0 },
  { x: 1, v: 1 },
];

// Single Figma component (no variants). Figma frame 120×200: the line sits at the left edge
// from y 22 (label 18 + gap 4) to the bottom, and the label runs to the right of it.
const meta = {
  title: 'ChartParts/Patch Line',
  component: ChartPatchLine,
  args: { x: 0, label: '패치 10/14' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1152` },
  },
  decorators: [
    (Story) => (
      <ChartContainer config={DUNGEON_SERIES} label="패치 주석선" className="w-30">
        <LineChart
          responsive
          width="100%"
          height={200}
          data={DATA}
          margin={{ top: CHART_GEOMETRY.patchMarginTop, right: 0, bottom: 0, left: 1 }}
        >
          <XAxis dataKey="x" type="number" domain={[0, 1]} hide />
          <YAxis hide />
          <Line dataKey="v" stroke="none" dot={false} activeDot={false} {...NO_ANIMATION} />
          <Story />
        </LineChart>
      </ChartContainer>
    ),
  ],
  play: async ({ canvas }) => {
    const label = await canvas.findByText('패치 10/14');
    // Label starts at the line (left: 1 keeps the 1px line inside the frame) and ends 4 above it.
    await expect(Number(label.getAttribute('x'))).toBe(1);
    // Figma label node 327:1153: y 0–18 in the 120×200 frame, so its middle is at 9.
    const box = (label as unknown as SVGTextElement).getBBox();
    await expect(box.y + box.height / 2).toBeCloseTo(9, 0);
  },
} satisfies Meta<typeof ChartPatchLine>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
