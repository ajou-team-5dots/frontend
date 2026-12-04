import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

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
};
