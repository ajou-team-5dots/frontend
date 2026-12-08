import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TokenSwatches } from './token-swatches';

// No Figma component exists for this token preview, so parameters.design is left out.
const meta = {
  title: 'Tokens/Color Swatches',
  component: TokenSwatches,
  parameters: {
    layout: 'padded',
  },
} satisfies Meta<typeof TokenSwatches>;

export default meta;

type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const Background: Story = {
  args: {
    group: 'bg',
  },
};

export const Status: Story = {
  args: {
    group: 'status',
  },
};

export const VizDungeon: Story = {
  args: {
    group: 'viz-dungeon',
  },
};

export const VizDiverging: Story = {
  args: {
    group: 'viz-diverging',
  },
};
