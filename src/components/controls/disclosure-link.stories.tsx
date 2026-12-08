import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { DisclosureLink } from './disclosure-link';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Expanded=False|True (03 · 컴포넌트 > 02 액션).
const meta = {
  title: 'Controls/Disclosure Link',
  component: DisclosureLink,
  args: { label: 'HP · 공격력 등 백과 보기', onExpandedChange: fn() },
  parameters: figma('965-6392'),
} satisfies Meta<typeof DisclosureLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {
  name: 'Expanded=False',
  parameters: figma('965-6384'),
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: args.label });
    const box = button.getBoundingClientRect();
    const icon = button.querySelector('svg')?.getBoundingClientRect();
    // Not from text, exact as Figma 965:6384: height 24, icon 16, icon–label gap 4.
    await expect({ height: box.height, icon: icon?.width }).toEqual({ height: 24, icon: 16 });
    await expect(getComputedStyle(button).columnGap).toBe('4px');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(args.onExpandedChange).toHaveBeenCalledWith(true);
  },
};

export const Expanded: Story = {
  name: 'Expanded=True',
  args: { defaultExpanded: true },
  parameters: figma('965-6388'),
};
