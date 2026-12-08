import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { InfoTrigger } from './info-trigger';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Info Trigger, State=Default|Hover|Focus).
// Hover and Focus are forced with storybook-addon-pseudo-states.
const meta = {
  title: 'Display/Info Trigger',
  component: InfoTrigger,
  args: { label: '판정 기준' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-196` },
  },
  decorators: [
    (Story) => (
      // Room for the focus ring (4px outside the button).
      <div className="p-ak-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InfoTrigger>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { design: { type: 'figma', url: `${FIGMA}292-178` } },
};

export const Hover: Story = {
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-184` },
    pseudo: { hover: true },
  },
};

export const Focus: Story = {
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-190` },
    pseudo: { focusVisible: true },
  },
};
