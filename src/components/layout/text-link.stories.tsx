import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { TextLink } from './text-link';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover (03 · 컴포넌트 > 05 탐색).
const meta = {
  title: 'Layout/Text Link',
  component: TextLink,
  args: { label: '바위산 상세 보기', href: '/dungeons/rock' },
  parameters: figma('965-6404'),
} satisfies Meta<typeof TextLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('965-6396'),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: '바위산 상세 보기' });
    const icon = link.querySelector('svg')?.getBoundingClientRect();
    // Not from text, exact as Figma 965:6396: height 24, chevron 16, gap 2.
    await expect({
      height: link.getBoundingClientRect().height,
      icon: icon?.width,
      gap: getComputedStyle(link).columnGap,
    }).toEqual({ height: 24, icon: 16, gap: '2px' });
  },
};

export const Hover: Story = {
  parameters: { ...figma('965-6400'), pseudo: { hover: true } },
};
