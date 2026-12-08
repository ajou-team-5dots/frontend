import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { SkeletonBlock } from './skeleton-block';

// Skeleton / Block is a single Figma component (1104:6081, 320×160 sample size).
const meta = {
  title: 'Display/Skeleton Block',
  component: SkeletonBlock,
  args: { className: 'h-40 w-80' },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=1104-6081',
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-ak-bg-canvas p-ak-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SkeletonBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-slot="skeleton"]');
    if (!block) throw new Error('Skeleton not found');
    const style = getComputedStyle(block);
    // Figma 1104:6081: radius 12, no border, white fill (bg/skeleton).
    await expect({
      radius: style.borderTopLeftRadius,
      border: style.borderTopWidth,
      bg: style.backgroundColor,
      width: block.getBoundingClientRect().width,
      height: block.getBoundingClientRect().height,
    }).toEqual({
      radius: '12px',
      border: '0px',
      bg: 'rgb(255, 255, 255)',
      width: 320,
      height: 160,
    });
  },
};
