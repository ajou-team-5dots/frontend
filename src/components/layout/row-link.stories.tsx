import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { Marker } from '@/components/foundation/marker';

import { RowLink } from './row-link';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// Figma Sample=Low name is text/tertiary (about 4.1:1, under 4.5:1). Kept as in Figma and
// recorded as a hold; only the low-sample link skips the color-contrast rule.
const LOW_A11Y = {
  config: { rules: [{ id: 'color-contrast', selector: '*:not([data-low-sample] *)' }] },
};

// One story per Figma variant: State=Default|Hover × Sample=Default|Low (Figma width 100).
const meta = {
  title: 'Layout/Row Link',
  component: RowLink,
  args: {
    label: '숲',
    href: '/dungeons/forest',
    marker: <Marker shape="circle" className="text-ak-viz-dungeon-forest" />,
    className: 'w-25',
  },
  parameters: figma('1043-13922'),
} satisfies Meta<typeof RowLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('1043-13890'),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: '숲' });
    const style = getComputedStyle(link);
    // Not from text, exact as Figma 1043:13890: 100×36, padding 6, gap 6, radius 4.
    await expect({
      width: link.getBoundingClientRect().width,
      height: link.getBoundingClientRect().height,
      padding: style.paddingLeft,
      gap: style.columnGap,
      radius: style.borderTopLeftRadius,
    }).toEqual({ width: 100, height: 36, padding: '6px', gap: '6px', radius: '4px' });
  },
};

export const Hover: Story = {
  parameters: { ...figma('1043-13898'), pseudo: { hover: true } },
};

export const Low: Story = {
  name: 'Default / Low',
  args: { lowSample: true },
  parameters: { ...figma('1043-13906'), a11y: LOW_A11Y },
};

export const HoverLow: Story = {
  name: 'Hover / Low',
  args: { lowSample: true },
  parameters: { ...figma('1043-13914'), pseudo: { hover: true }, a11y: LOW_A11Y },
};
