import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';

import { Select } from './select';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

const STAGES = [
  { value: 'all', label: '전체 단계' },
  { value: '1', label: '1단계' },
  { value: '2', label: '2단계' },
  { value: '3', label: '3단계' },
  { value: '4', label: '4단계' },
  { value: '5', label: '5단계' },
];

// One story per Figma variant: State=Default|Hover|Focus|Open|Disabled (Value "전체 단계").
// Hover/Focus are forced with storybook-addon-pseudo-states; Open uses defaultOpen.
const meta = {
  title: 'Filters/Select',
  component: Select,
  args: { options: STAGES, label: '단계', defaultValue: 'all' },
  parameters: figma('291-164'),
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('291-144'),
};

export const Hover: Story = {
  parameters: { ...figma('291-148'), pseudo: { hover: true } },
};

export const Focus: Story = {
  parameters: { ...figma('291-156'), pseudo: { focusVisible: true } },
};

export const Open: Story = {
  args: { defaultOpen: true },
  parameters: figma('291-152'),
  // The open menu is portaled to <body>; keep it off the docs page so it does not cover it.
  tags: ['!autodocs'],
  play: async () => {
    const options = await screen.findAllByRole('option');
    await expect(options).toHaveLength(STAGES.length);
    // Figma: the menu is as wide as the 200-wide trigger, so items are 190×36.
    const { width, height } = options[0].getBoundingClientRect();
    await expect({ width, height }).toEqual({ width: 190, height: 36 });
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: figma('291-160'),
};
