import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

function textWidth(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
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
    await document.fonts.ready;
    // The popup is in a portal, outside the story canvas.
    const popup = await screen.findByText('1%');
    const box = popup.getBoundingClientRect();
    // Not from text, exact as Figma 292:287: height 34 (20 line + 6 + 6 + 1 + 1), radius 8.
    await expect(box.height).toBe(34);
    await expect(getComputedStyle(popup).borderTopLeftRadius).toBe('8px');
    // Hug: width = text + 12 + 12 + 1 + 1 (Figma 48 on macOS).
    await expectSum(box.width, textWidth(popup) + 26);
  },
};
