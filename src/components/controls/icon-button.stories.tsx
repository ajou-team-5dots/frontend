import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { IconButton } from './icon-button';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Variant=Outline|Tonal × State (03 · 컴포넌트 > 02 액션).
// Hover/Pressed/Focus are forced with storybook-addon-pseudo-states.
const meta = {
  title: 'Controls/Icon Button',
  component: IconButton,
  args: { icon: 'chevron-right', label: '다음 기간', variant: 'outline' },
  parameters: figma('288-242'),
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OutlineDefault: Story = {
  name: 'Outline / Default',
  args: { variant: 'outline' },
  parameters: figma('288-182'),
};

export const OutlineHover: Story = {
  name: 'Outline / Hover',
  args: { variant: 'outline' },
  parameters: { ...figma('288-185'), pseudo: { hover: true } },
};

export const OutlinePressed: Story = {
  name: 'Outline / Pressed',
  args: { variant: 'outline' },
  parameters: { ...figma('288-188'), pseudo: { active: true } },
};

export const OutlineFocus: Story = {
  name: 'Outline / Focus',
  args: { variant: 'outline' },
  parameters: { ...figma('288-191'), pseudo: { focusVisible: true } },
};

export const OutlineDisabled: Story = {
  name: 'Outline / Disabled',
  args: { variant: 'outline', disabled: true },
  parameters: figma('288-194'),
};

export const TonalDefault: Story = {
  name: 'Tonal / Default',
  args: { variant: 'tonal' },
  parameters: figma('288-212'),
};

export const TonalHover: Story = {
  name: 'Tonal / Hover',
  args: { variant: 'tonal' },
  parameters: { ...figma('288-215'), pseudo: { hover: true } },
};

export const TonalPressed: Story = {
  name: 'Tonal / Pressed',
  args: { variant: 'tonal' },
  parameters: { ...figma('288-218'), pseudo: { active: true } },
};

export const TonalFocus: Story = {
  name: 'Tonal / Focus',
  args: { variant: 'tonal' },
  parameters: { ...figma('288-221'), pseudo: { focusVisible: true } },
};

export const TonalDisabled: Story = {
  name: 'Tonal / Disabled',
  args: { variant: 'tonal', disabled: true },
  parameters: figma('288-224'),
};

// Not a Figma variant: Disabled look with aria-disabled (the next button at the last period, with
// its Hint). It stays focusable, but a click or Enter does nothing.
export const AriaDisabled: Story = {
  name: 'Outline / Disabled (aria-disabled, behavior)',
  args: { variant: 'outline', 'aria-disabled': true, onClick: fn() },
  parameters: figma('288-194'),
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: '다음 기간' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
