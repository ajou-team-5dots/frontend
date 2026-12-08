import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Button } from './button';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Variant=Primary|Secondary|Ghost × State (03 · 컴포넌트 > 02 액션).
// Hover/Pressed/Focus are forced with storybook-addon-pseudo-states.
const meta = {
  title: 'Controls/Button',
  component: Button,
  args: { children: '버튼', variant: 'primary' },
  parameters: figma('288-181'),
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PrimaryDefault: Story = {
  name: 'Primary / Default',
  args: { variant: 'primary' },
  parameters: figma('288-61'),
};

export const PrimaryHover: Story = {
  name: 'Primary / Hover',
  args: { variant: 'primary' },
  parameters: { ...figma('288-65'), pseudo: { hover: true } },
};

export const PrimaryPressed: Story = {
  name: 'Primary / Pressed',
  args: { variant: 'primary' },
  parameters: { ...figma('288-69'), pseudo: { active: true } },
};

export const PrimaryFocus: Story = {
  name: 'Primary / Focus',
  args: { variant: 'primary' },
  parameters: { ...figma('288-73'), pseudo: { focusVisible: true } },
};

export const PrimaryDisabled: Story = {
  name: 'Primary / Disabled',
  args: { variant: 'primary', disabled: true },
  parameters: figma('288-77'),
};

export const SecondaryDefault: Story = {
  name: 'Secondary / Default',
  args: { variant: 'secondary' },
  parameters: figma('288-101'),
};

export const SecondaryHover: Story = {
  name: 'Secondary / Hover',
  args: { variant: 'secondary' },
  parameters: { ...figma('288-105'), pseudo: { hover: true } },
};

export const SecondaryPressed: Story = {
  name: 'Secondary / Pressed',
  args: { variant: 'secondary' },
  parameters: { ...figma('288-109'), pseudo: { active: true } },
};

export const SecondaryFocus: Story = {
  name: 'Secondary / Focus',
  args: { variant: 'secondary' },
  parameters: { ...figma('288-113'), pseudo: { focusVisible: true } },
};

export const SecondaryDisabled: Story = {
  name: 'Secondary / Disabled',
  args: { variant: 'secondary', disabled: true },
  parameters: figma('288-117'),
};

export const GhostDefault: Story = {
  name: 'Ghost / Default',
  args: { variant: 'ghost' },
  parameters: figma('288-141'),
};

export const GhostHover: Story = {
  name: 'Ghost / Hover',
  args: { variant: 'ghost' },
  parameters: { ...figma('288-145'), pseudo: { hover: true } },
};

export const GhostPressed: Story = {
  name: 'Ghost / Pressed',
  args: { variant: 'ghost' },
  parameters: { ...figma('288-149'), pseudo: { active: true } },
};

export const GhostFocus: Story = {
  name: 'Ghost / Focus',
  args: { variant: 'ghost' },
  parameters: { ...figma('288-153'), pseudo: { focusVisible: true } },
};

export const GhostDisabled: Story = {
  name: 'Ghost / Disabled',
  args: { variant: 'ghost', disabled: true },
  parameters: figma('288-157'),
};

// Component property Leading icon=true (not a separate variant). Figma keeps the default
// Icon/chevron-left in icon/primary, so the code does the same.
export const LeadingIcon: Story = {
  name: 'Leading icon',
  args: { variant: 'secondary', icon: 'chevron-left' },
  parameters: figma('288-101'),
};

// Not a Figma variant: Disabled look with aria-disabled (for a Hint tooltip, e.g. 조건 초기화). It
// stays focusable, but a click or Enter does nothing.
export const AriaDisabled: Story = {
  name: 'Ghost / Disabled (aria-disabled, behavior)',
  args: { variant: 'ghost', 'aria-disabled': true, onClick: fn() },
  parameters: figma('288-157'),
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: '버튼' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
