import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { StatusUpdating } from './status-updating';

// Status / 업데이트 중 is a single Figma component (1104:6086).
const meta = {
  title: 'Display/Status Updating',
  component: StatusUpdating,
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=1104-6086',
    },
  },
} satisfies Meta<typeof StatusUpdating>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const status = within(canvasElement).getByRole('status');
    const ring = status.querySelector('svg')?.getBoundingClientRect();
    const style = getComputedStyle(status);
    // Not from text, exact as Figma 1104:6086: ring 12, gap 6, AK/Caption 13/18, height 18.
    await expect({
      ring: ring?.width,
      gap: style.columnGap,
      fontSize: style.fontSize,
      height: status.getBoundingClientRect().height,
    }).toEqual({ ring: 12, gap: '6px', fontSize: '13px', height: 18 });
  },
};
