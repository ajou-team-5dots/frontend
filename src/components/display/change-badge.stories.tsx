import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { ChangeBadge } from './change-badge';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma text node sizes (proportional digits, as in Figma). Font rounding is allowed under 1px
// per character, so a group of n characters may be off by less than n px.
async function expectNear(actual: number, figma: number, chars: number) {
  await document.fonts.ready;
  await expect(Math.abs(actual - figma)).toBeLessThan(chars);
}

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
  play: async ({ canvasElement }) => {
    const badge = canvasElement.querySelector('span');
    if (!badge) throw new Error('Change Badge not found');
    const box = badge.getBoundingClientRect();
    // Figma 292:264: 68×28.
    await expectNear(box.width, 68, 2);
    await expectNear(box.height, 28, 1);
  },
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
  play: async ({ canvasElement }) => {
    const badge = canvasElement.querySelector('span');
    if (!badge) throw new Error('Change Badge not found');
    const box = badge.getBoundingClientRect();
    // Figma 292:284: 49×28.
    await expectNear(box.width, 49, 2);
    await expectNear(box.height, 28, 1);
  },
};
