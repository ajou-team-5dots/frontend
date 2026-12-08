import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChartXAxisLabels } from './x-axis-labels';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

const DAYS = ['11/23', '11/24', '11/25', '11/26', '11/27', '11/28', '11/29'];

// Single Figma component (no variants). Figma frame 560×20 with seven labels "11/23"–"11/29".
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
    const first = await canvas.findByText('11/23');
    if (!first.parentElement) throw new Error('label row not found');
    const row = first.parentElement.getBoundingClientRect();
    const labels = [...canvasElement.querySelectorAll('span')].map((span) =>
      span.getBoundingClientRect(),
    );
    // Figma 327:1182: frame 560 × 20, seven equal cells (80 each), each label centered in its
    // cell (Figma cell centers 40, 120, …, 520). Text widths differ by 1–2px between macOS and
    // Linux Chromium, so the label centers are compared, not their edges.
    await expect(row.width).toBe(560);
    await expect(row.height).toBe(20);
    await expect(labels).toHaveLength(7);
    await Promise.all(
      labels.map(async (label, i) => {
        await expect(label.width).toBe(80);
        const range = document.createRange();
        range.selectNodeContents(canvas.getByText(DAYS[i]));
        const text = range.getBoundingClientRect();
        await expect(
          Math.abs(text.left + text.width / 2 - row.left - (40 + 80 * i)),
        ).toBeLessThanOrEqual(0.5);
      }),
    );
    // Proportional figures, as Figma draws chart numbers.
    await expect(getComputedStyle(canvas.getByText('11/24')).fontVariantNumeric).toBe('normal');
  },
};
