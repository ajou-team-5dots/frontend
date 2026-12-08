import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChartLowSampleLegendItem } from './low-sample-legend-item';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Legend Item (291:114) with Marker Fill=Hatch or Hollow: the last item of a chart legend that
// draws low-sample marks. Figma 1073:16918 is the hatch one in the categorical 100% bar.
const meta = {
  title: 'ChartParts/Low Sample Legend Item',
  component: ChartLowSampleLegendItem,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}1073-16918` },
  },
} satisfies Meta<typeof ChartLowSampleLegendItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Hatch: Story = {
  args: { label: '표본 부족(분류한 런 30 미만)', swatch: 'hatch' },
  play: async ({ canvas, canvasElement }) => {
    const item = await canvas.findByText('표본 부족(분류한 런 30 미만)');
    // Legend Item: AK/Body/S (14/20) text/secondary, marker 12, gap 6.
    await expect(getComputedStyle(item).fontSize).toBe('14px');
    await expect(getComputedStyle(item).color).toBe('rgb(76, 98, 113)');
    await expect(getComputedStyle(item).columnGap).toBe('6px');
    const swatch = canvasElement.querySelector('svg');
    await expect(swatch?.getAttribute('width')).toBe('12');
    await expect(canvasElement.querySelector('[data-slot="chart-hatch"]')).not.toBeNull();
  },
};

// Line charts: Circle · Hollow, a 1.5 ring 8 across.
export const Hollow: Story = {
  args: { label: '표본 부족(그날 교전 30회 미만)', swatch: 'hollow' },
  play: async ({ canvasElement }) => {
    const ring = canvasElement.querySelector('circle');
    if (!ring) throw new Error('ring not found');
    await expect(ring.getAttribute('r')).toBe('3.25');
    await expect(ring.getAttribute('stroke-width')).toBe('1.5');
  },
};
