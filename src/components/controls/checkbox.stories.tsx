import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Checkbox } from './checkbox';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Value=Off|On|Mixed × State=Default|Hover|Focus|Disabled
// (03 · 컴포넌트 > 03 선택). Hover/Focus are forced with storybook-addon-pseudo-states.
const meta = {
  title: 'Controls/Checkbox',
  component: Checkbox,
  args: { label: '패치 표시' },
  parameters: figma('290-159'),
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OffDefault: Story = {
  name: 'Off / Default',
  args: { defaultChecked: false },
  parameters: figma('290-107'),
};

export const OffHover: Story = {
  name: 'Off / Hover',
  args: { defaultChecked: false },
  parameters: { ...figma('290-110'), pseudo: { hover: true } },
};

export const OffFocus: Story = {
  name: 'Off / Focus',
  args: { defaultChecked: false },
  parameters: { ...figma('290-113'), pseudo: { focusVisible: true } },
};

export const OffDisabled: Story = {
  name: 'Off / Disabled',
  args: { defaultChecked: false, disabled: true },
  parameters: figma('290-116'),
};

export const OnDefault: Story = {
  name: 'On / Default',
  args: { defaultChecked: true },
  parameters: figma('290-119'),
};

export const OnHover: Story = {
  name: 'On / Hover',
  args: { defaultChecked: true },
  parameters: { ...figma('290-124'), pseudo: { hover: true } },
};

export const OnFocus: Story = {
  name: 'On / Focus',
  args: { defaultChecked: true },
  parameters: { ...figma('290-129'), pseudo: { focusVisible: true } },
};

export const OnDisabled: Story = {
  name: 'On / Disabled',
  args: { defaultChecked: true, disabled: true },
  parameters: figma('290-134'),
};

export const MixedDefault: Story = {
  name: 'Mixed / Default',
  args: { indeterminate: true },
  parameters: figma('290-139'),
};

export const MixedHover: Story = {
  name: 'Mixed / Hover',
  args: { indeterminate: true },
  parameters: { ...figma('290-144'), pseudo: { hover: true } },
};

export const MixedFocus: Story = {
  name: 'Mixed / Focus',
  args: { indeterminate: true },
  parameters: { ...figma('290-149'), pseudo: { focusVisible: true } },
};

export const MixedDisabled: Story = {
  name: 'Mixed / Disabled',
  args: { indeterminate: true, disabled: true },
  parameters: figma('290-154'),
};
