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
    await document.fonts.ready;
    const first = await canvas.findByText('11/10');
    if (!first.parentElement) throw new Error('label row not found');
    const row = first.parentElement.getBoundingClientRect();
    const labels = [...canvasElement.querySelectorAll('span')].map((span) =>
      span.getBoundingClientRect(),
    );
    // Figma 327:1182: frame 560 × 20, seven labels spread edge to edge.
    await expect(row.width).toBe(560);
    await expect(row.height).toBe(20);
    await expect(labels).toHaveLength(7);
    // Text widths differ by 1–2px between macOS and Linux Chromium, so the label positions
    // (Figma x 0, 88.67, …, 530) are checked as structure: first starts at the left edge, last
    // ends at the right edge, equal gaps between (justify-between).
    await expect(labels[0].left - row.left).toBe(0);
    await expect(Math.abs(labels[6].right - row.right)).toBeLessThanOrEqual(0.5);
    const gaps = labels.slice(1).map((label, i) => label.left - labels[i].right);
    await Promise.all(
      gaps.map(async (gap) => expect(Math.abs(gap - gaps[0])).toBeLessThanOrEqual(0.5)),
    );
    // Proportional figures, as Figma draws chart numbers.
    await expect(getComputedStyle(canvas.getByText('11/11')).fontVariantNumeric).toBe('normal');
  },
};
