import { Select as SelectPrimitive } from '@base-ui/react/select';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { MenuItem } from './menu-item';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover|Selected|Disabled.
// A Menu Item is a Select.Item, so each story renders it inside a Select root (value "selected")
// and a listbox, at the Figma set width of 200. Hover is forced with storybook-addon-pseudo-states.
const meta = {
  title: 'Filters/Menu Item',
  component: MenuItem,
  args: { label: '전체 단계', value: 'all' },
  parameters: figma('392-1782'),
  decorators: [
    (Story) => (
      <SelectPrimitive.Root value="selected">
        <div role="listbox" aria-label="단계" className="w-50">
          <Story />
        </div>
      </SelectPrimitive.Root>
    ),
  ],
} satisfies Meta<typeof MenuItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('392-1766'),
};

export const Hover: Story = {
  parameters: { ...figma('392-1770'), pseudo: { hover: true } },
};

export const Selected: Story = {
  args: { value: 'selected' },
  parameters: figma('392-1774'),
  play: async ({ canvasElement }) => {
    // Figma 392:1774: bg/selected #e7effc, AK/Label/M-Strong (700), text/action #2457a6.
    const style = getComputedStyle(within(canvasElement).getByRole('option'));
    await expect({
      background: style.backgroundColor,
      weight: style.fontWeight,
      color: style.color,
    }).toEqual({ background: 'rgb(231, 239, 252)', weight: '700', color: 'rgb(36, 87, 166)' });
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: figma('392-1778'),
};
