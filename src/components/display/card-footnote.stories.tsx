import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { CardFootnote } from './card-footnote';

// Card Footnote is a single Figma component (963:4177), so there is one story.
const meta = {
  title: 'Display/Card Footnote',
  component: CardFootnote,
  args: { children: '교전 수 = 그날 시작한 던전 교전 수(2~5단계)' },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=963-4177',
    },
  },
  decorators: [
    (Story) => (
      // Figma width 778 (fills the card or section).
      <div className="w-194.5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CardFootnote>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    // Figma 963:4177: 778×31 = divider 1 + gap 12 + Caption 18.
    const box = canvasElement.querySelector('[data-slot="card-footnote"]')?.getBoundingClientRect();
    await expect({ width: box?.width, height: box?.height }).toEqual({ width: 778, height: 31 });
  },
};
