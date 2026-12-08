import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { NavGroup } from './nav-group';
import { NavItem } from './nav-item';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Expanded=False|True (03 · 컴포넌트 > 05 탐색). The items are
// Nav Item Level=Sub without the chevron, as in Figma. Stories sit in the sidebar's inner width.
const meta = {
  title: 'Layout/Nav Group',
  component: NavGroup,
  args: {
    label: '일반 몬스터',
    children: (
      <>
        <NavItem level="sub" href="#" label="고대의 균열 추적자" trailing={false} />
        <NavItem level="sub" href="#" label="각성한 균열 추적자" trailing={false} />
        <NavItem level="sub" href="#" label="낡은 균열 추적자" trailing={false} />
      </>
    ),
  },
  parameters: figma('319-918'),
  decorators: [
    (Story) => (
      <div className="w-(--ak-layout-sidebar-width) px-ak-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NavGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ExpandedFalse: Story = {
  name: 'Expanded=False',
  args: { defaultOpen: false },
  parameters: figma('319-882'),
};

export const ExpandedTrue: Story = {
  name: 'Expanded=True',
  args: { defaultOpen: true },
  parameters: figma('319-900'),
};
