import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FilterChip } from './filter-chip';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover|Selected|Focus|Disabled (03 · 컴포넌트 > 03 선택).
// Not used on a screen yet; built to the design-system spec.
const meta = {
  title: 'Controls/Filter Chip',
  component: FilterChip,
  args: { children: '균열' },
  parameters: figma('290-172'),
} satisfies Meta<typeof FilterChip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('290-160'),
};

export const Hover: Story = {
  parameters: { ...figma('290-162'), pseudo: { hover: true } },
};

export const Selected: Story = {
  args: { defaultPressed: true },
  parameters: figma('290-164'),
};

export const Focus: Story = {
  parameters: { ...figma('290-168'), pseudo: { focusVisible: true } },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: figma('290-170'),
};
