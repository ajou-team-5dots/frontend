import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma text node sizes (proportional digits, as in Figma). Font rounding is allowed under 1px
// per character, so a group of n characters may be off by less than n px.
async function expectNear(actual: number, figma: number, chars: number) {
  await document.fonts.ready;
  await expect(Math.abs(actual - figma)).toBeLessThan(chars);
}

// Figma Tooltip has Type=Value|Data. Only Value is here; Type=Data (292:289) is the chart
// tooltip and is built with the chart parts in #11.
const meta = {
  title: 'Display/Tooltip',
  component: Tooltip,
  parameters: {
    design: { type: 'figma', url: `${FIGMA}292-311` },
  },
  decorators: [
    (Story) => (
      // Room above the trigger for the open tooltip.
      <div className="pt-ak-64 pl-ak-24">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Value: Story = {
  // Opened from the start so the story shows the Figma variant.
  args: { defaultOpen: true },
  parameters: { design: { type: 'figma', url: `${FIGMA}292-287` } },
  render: (args) => (
    <Tooltip {...args}>
      {/* The value is in the trigger's name: Base UI does not announce the tooltip itself. */}
      <TooltipTrigger
        aria-label="숲 · 사망률 1%"
        className="block size-ak-12 rounded-xs bg-ak-viz-dungeon-forest outline-hidden focus-visible:shadow-ak-focus-ring"
      />
      <TooltipContent>1%</TooltipContent>
    </Tooltip>
  ),
  play: async () => {
    // The popup is in a portal, outside the story canvas.
    const box = (await screen.findByText('1%')).getBoundingClientRect();
    // Figma 292:287: 48×34.
    await expectNear(box.width, 48, 2);
    await expectNear(box.height, 34, 1);
  },
};
