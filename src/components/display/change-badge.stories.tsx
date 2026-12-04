import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ChangeBadge } from './change-badge';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// One story per Figma variant (Change Badge, Tone × Direction: the 5 pairs Figma defines).
const meta = {
  title: 'Display/Change Badge',
  component: ChangeBadge,
  args: { tone: 'harder', direction: 'down', value: '3%' },
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-286` },
  },
} satisfies Meta<typeof ChangeBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HarderDown: Story = {
  name: 'Harder / Down',
  args: { tone: 'harder', direction: 'down', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-264` } },
};

export const HarderUp: Story = {
  name: 'Harder / Up',
  args: { tone: 'harder', direction: 'up', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-269` } },
};

export const EasierDown: Story = {
  name: 'Easier / Down',
  args: { tone: 'easier', direction: 'down', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-274` } },
};

export const EasierUp: Story = {
  name: 'Easier / Up',
  args: { tone: 'easier', direction: 'up', value: '3%' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-279` } },
};

export const Neutral: Story = {
  name: 'Neutral / None',
  args: { tone: 'neutral' },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-284` } },
};
