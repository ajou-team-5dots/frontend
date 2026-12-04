import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { AnchorTab } from './anchor-tab';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover|Active|Focus (03 · 컴포넌트 > 03 선택).
// Active comes from the page's scroll position (scroll-spy), so it is a prop here.
const meta = {
  title: 'Controls/Anchor Tab',
  component: AnchorTab,
  args: { children: '최근 변화', href: '#recent-changes' },
  parameters: figma('290-185'),
} satisfies Meta<typeof AnchorTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('290-173'),
};

export const Hover: Story = {
  parameters: { ...figma('290-176'), pseudo: { hover: true } },
};

export const Active: Story = {
  args: { active: true },
  parameters: figma('290-179'),
};

export const Focus: Story = {
  parameters: { ...figma('290-182'), pseudo: { focusVisible: true } },
};
