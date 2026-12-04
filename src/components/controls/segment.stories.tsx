import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Segment } from './segment';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Selected|Default|Hover|Focus|Disabled (03 · 컴포넌트 > 03 선택).
// A Segment alone is a toggle button; in the app it always sits inside a Segmented Control.
const meta = {
  title: 'Controls/Segment',
  component: Segment,
  args: { children: '일간' },
  parameters: figma('290-93'),
} satisfies Meta<typeof Segment>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Selected: Story = {
  args: { defaultPressed: true },
  parameters: figma('290-83'),
};

export const Default: Story = {
  parameters: figma('290-85'),
};

export const Hover: Story = {
  parameters: { ...figma('290-87'), pseudo: { hover: true } },
};

export const Focus: Story = {
  parameters: { ...figma('290-89'), pseudo: { focusVisible: true } },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: figma('290-91'),
};
