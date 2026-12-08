import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Marker } from '@/components/foundation/marker';

import { NavItem } from './nav-item';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Level=Top|Item|Sub × State=Default|Hover|Selected|Focus
// (03 · 컴포넌트 > 05 탐색). Stories sit in the sidebar's inner width (244 − 12 × 2 = 220).
const meta = {
  title: 'Layout/Nav Item',
  component: NavItem,
  args: { href: '#', label: '숲' },
  parameters: figma('291-301'),
  decorators: [
    (Story) => (
      <div className="w-(--ak-layout-sidebar-width) px-ak-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NavItem>;

export default meta;

type Story = StoryObj<typeof meta>;

const top = { level: 'top', label: '전체 대시보드' } as const;
const item = {
  level: 'item',
  label: '숲',
  leading: <Marker shape="circle" className="text-ak-viz-dungeon-forest" />,
} as const;
const sub = { level: 'sub', label: '고대의 균열 추적자' } as const;

export const TopDefault: Story = {
  name: 'Top · Default',
  args: top,
  parameters: figma('291-233'),
};

export const TopHover: Story = {
  name: 'Top · Hover',
  args: top,
  parameters: { ...figma('291-239'), pseudo: { hover: true } },
};

export const TopSelected: Story = {
  name: 'Top · Selected',
  args: { ...top, selected: true },
  parameters: figma('291-245'),
};

export const TopFocus: Story = {
  name: 'Top · Focus',
  args: top,
  parameters: { ...figma('291-251'), pseudo: { focusVisible: true } },
};

export const ItemDefault: Story = {
  name: 'Item · Default',
  args: item,
  parameters: figma('291-257'),
};

export const ItemHover: Story = {
  name: 'Item · Hover',
  args: item,
  parameters: { ...figma('291-264'), pseudo: { hover: true } },
};

export const ItemSelected: Story = {
  name: 'Item · Selected',
  args: { ...item, selected: true },
  parameters: figma('291-271'),
};

export const ItemFocus: Story = {
  name: 'Item · Focus',
  args: item,
  parameters: { ...figma('291-278'), pseudo: { focusVisible: true } },
};

export const SubDefault: Story = {
  name: 'Sub · Default',
  args: sub,
  parameters: figma('291-285'),
};

export const SubHover: Story = {
  name: 'Sub · Hover',
  args: sub,
  parameters: { ...figma('291-289'), pseudo: { hover: true } },
};

export const SubSelected: Story = {
  name: 'Sub · Selected',
  args: { ...sub, selected: true },
  parameters: figma('291-293'),
};

export const SubFocus: Story = {
  name: 'Sub · Focus',
  args: sub,
  parameters: { ...figma('291-297'), pseudo: { focusVisible: true } },
};
