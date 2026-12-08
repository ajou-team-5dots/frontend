import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Line, LineChart, XAxis } from 'recharts';
import { expect, waitFor } from 'storybook/test';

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

// One story per Figma variant (Ticks=3|5). Figma frame 480×200: plot inset 4 top and bottom,
// grid from x 48 to the right edge.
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
            margin={CHART_GEOMETRY.margin}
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

/**
 * Compares the drawn lines with the Figma rectangles: stroke box top (y1 − width/2) per line,
 * grid from x 48 to the frame's right edge 480.
 */
function expectLines(gridTops: number[], baselineTop: number): Story['play'] {
  return async ({ canvas, canvasElement }) => {
    await canvas.findByText('0');
    // The baseline sits in a lower z-index layer, which can mount a render later.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-chart-line="baseline"]')).not.toBeNull(),
    );
    const box = (line: Element) => ({
      top: Number(line.getAttribute('y1')) - Number(line.getAttribute('stroke-width')) / 2,
      x1: Number(line.getAttribute('x1')),
      x2: Number(line.getAttribute('x2')),
    });
    const grid = [...canvasElement.querySelectorAll('[data-chart-line="grid"]')].map(box);
    const [baseline] = [...canvasElement.querySelectorAll('[data-chart-line="baseline"]')].map(box);
    // The grid also draws a line at 0, under the baseline.
    await expect(grid.map((line) => line.top).sort((a, b) => a - b)).toEqual([
      ...gridTops,
      baselineTop,
    ]);
    await expect(baseline.top).toBe(baselineTop);
    await Promise.all(
      [...grid, baseline].map(async (line) => {
        await expect(line.x1).toBe(48);
        await expect(line.x2).toBe(480);
      }),
    );
  };
}

export const Ticks3: Story = {
  args: { tickCount: 3, max: 100 },
  play: async (context) => {
    await Promise.all(
      ['0', '50', '100'].map(async (label) =>
        expect(await context.canvas.findByText(label)).toBeInTheDocument(),
      ),
    );
    // Figma 327:1159: Grid y 4 · 100, Baseline y 196 (96 apart).
    await expectLines([4, 100], 196)?.(context);
    // Figma labels "100" (top −5) and "0" (top 187) are 18 tall: middles at 4 and 196.
    const middle = async (text: string) => {
      const box = ((await context.canvas.findByText(text)) as unknown as SVGTextElement).getBBox();
      return box.y + box.height / 2;
    };
    await expect(await middle('100')).toBeCloseTo(4, 0);
    await expect(await middle('0')).toBeCloseTo(196, 0);
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1159` } },
};

// Not a Figma variant: Ticks=5 (327:1166) built from exact tick values with a different label
// color, to check the tick props. Lines must land where Figma draws Ticks=5.
export const TicksArray: Story = {
  args: { ticks: [0, 500, 1000, 1500, 2000], labelClassName: 'fill-ak-text-secondary' },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1166` } },
  play: async (context) => {
    await expect(await context.canvas.findByText('1,500')).toHaveClass('fill-ak-text-secondary');
    await expectLines([4, 52, 100, 148], 196)?.(context);
  },
};

export const Ticks5: Story = {
  args: { tickCount: 5, max: 2000 },
  play: async (context) => {
    await Promise.all(
      ['0', '500', '1,000', '1,500', '2,000'].map(async (label) =>
        expect(await context.canvas.findByText(label)).toBeInTheDocument(),
      ),
    );
    // Figma 327:1166: Grid y 4 · 52 · 100 · 148, Baseline y 196 (48 apart).
    await expectLines([4, 52, 100, 148], 196)?.(context);
  },
  parameters: { design: { type: 'figma', url: `${FIGMA}327-1166` } },
};
