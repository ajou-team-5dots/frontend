import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BarChart, XAxis, YAxis } from 'recharts';
import { expect } from 'storybook/test';

import { DATAVIZ } from '@/styles/tokens';

import { ChartBar } from './bar';
import { CHART_GEOMETRY, DUNGEON_SERIES } from './chart-config';
import { ChartContainer } from './chart-container';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const DATA = [{ name: '전체', rate: 94.3 }];

// One story per Figma variant (Type=Value|Muted|Low-sample|Death). Figma frame 40×160: the bar
// fills the plot under the label row (AK/Caption 18 + gap 4), so the value axis tops out at the value here.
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
          margin={{ top: CHART_GEOMETRY.barLabelMarginTop, right: 0, bottom: 0, left: 0 }}
        >
          <XAxis dataKey="name" hide />
          <YAxis hide domain={[0, 'dataMax']} />
          <Story />
        </BarChart>
      </ChartContainer>
    ),
  ],
} satisfies Meta<typeof ChartBar>;

export default meta;

type Story = StoryObj<typeof meta>;

// Checks the bar fill (Figma variable) and the value label color class for one Type.
function expectBar(fill: string, labelClass: string): Story['play'] {
  return async ({ canvas, canvasElement }) => {
    const label = await canvas.findByText('94.3%');
    await expect(label).toHaveClass(labelClass);
    // Figma label node: y 0–18 in the 40×160 frame, so its middle is at 9.
    const box = (label as unknown as SVGTextElement).getBBox();
    await expect(box.y + box.height / 2).toBeCloseTo(9, 0);
    const bar = canvasElement.querySelector('path.recharts-rectangle');
    await expect(bar).toHaveAttribute('fill', fill);
  };
}

export const Value: Story = {
  args: { barType: 'value' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-973` } },
  play: expectBar('var(--ak-viz-emphasis-value)', 'fill-ak-text-primary'),
};

export const Muted: Story = {
  args: { barType: 'muted' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-976` } },
  play: expectBar('var(--ak-viz-emphasis-muted)', 'fill-ak-text-primary'),
};

export const LowSample: Story = {
  args: { barType: 'low-sample' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-979` } },
  play: expectBar('var(--ak-viz-low-sample)', 'fill-ak-text-secondary'),
};

// Not Figma variants: the other outcome colors and a free Data Viz color, same frame and label.
export const Kill: Story = {
  args: { barType: 'kill' },
  play: expectBar('var(--ak-viz-outcome-kill)', 'fill-ak-text-primary'),
};

export const Unresolved: Story = {
  args: { barType: 'unresolved' },
  play: expectBar('var(--ak-viz-outcome-unresolved)', 'fill-ak-text-primary'),
};

export const CustomColor: Story = {
  args: { color: DATAVIZ.role.boss },
  play: expectBar('var(--ak-viz-role-boss)', 'fill-ak-text-primary'),
};

export const Death: Story = {
  args: { barType: 'death' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-982` } },
  play: expectBar('var(--ak-viz-outcome-death)', 'fill-ak-text-primary'),
};
