import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChartXAxisLabels } from './x-axis-labels';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const DAYS = ['11/10', '11/11', '11/12', '11/13', '11/14', '11/15', '11/16'];

// Single Figma component (no variants). Figma frame 560×20 with seven labels "11/10"–"11/16".
const meta = {
  title: 'ChartParts/X Axis Labels',
  component: ChartXAxisLabels,
  args: { labels: DAYS },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}327-1182` },
  },
  decorators: [
    (Story) => (
      <div className="w-140">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChartXAxisLabels>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, canvasElement }) => {
    const first = await canvas.findByText('11/10');
    const row = first.parentElement?.getBoundingClientRect();
    const left = (text: string) =>
      canvas.getByText(text).getBoundingClientRect().left - (row?.left ?? 0);
    // Figma 327:1182: frame 20 tall; labels at x 0, 88.67, …, 530 (the last ends at 560).
    await expect(row?.height).toBe(20);
    await expect(left('11/10')).toBe(0);
    await expect(left('11/11')).toBeCloseTo(88.67, 0);
    await expect(left('11/16')).toBeCloseTo(530, 0);
    await expect(canvasElement.querySelectorAll('span')).toHaveLength(7);
    // Figma draws chart numbers with proportional figures: "11/11" is 28 wide.
    const label = canvas.getByText('11/11');
    await expect(getComputedStyle(label).fontVariantNumeric).toBe('normal');
    await expect(label.getBoundingClientRect().width).toBeCloseTo(28, 0);
  },
};
