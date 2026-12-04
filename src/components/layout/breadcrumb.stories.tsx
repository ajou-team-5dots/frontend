import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Breadcrumb } from './breadcrumb';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Depth=2|3|4 (03 · 컴포넌트 > 05 탐색). Depth is the number of
// items. Where 던전·몬스터·역할 link to is not decided yet (확인 필요), so only 메인 has a link.
const meta = {
  title: 'Layout/Breadcrumb',
  component: Breadcrumb,
  parameters: figma('291-315'),
} satisfies Meta<typeof Breadcrumb>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Depth2: Story = {
  name: 'Depth=2',
  args: { items: [{ label: '메인', href: '/' }, { label: '던전' }] },
  parameters: figma('291-302'),
};

export const Depth3: Story = {
  name: 'Depth=3',
  args: { items: [{ label: '메인', href: '/' }, { label: '던전' }, { label: '숲' }] },
  parameters: figma('291-307'),
};

export const Depth4: Story = {
  name: 'Depth=4',
  args: {
    items: [
      { label: '메인', href: '/' },
      { label: '몬스터' },
      { label: '일반' },
      { label: '고대의 균열 추적자' },
    ],
  },
  parameters: figma('331-1218'),
};
