import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SearchResultItem } from './search-result-item';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: State=Default|Hover (03 · 컴포넌트 > 05 탐색). The query "균열"
// highlight comes from the Sidebar Search=On instance. Stories sit in the sidebar's inner width.
const meta = {
  title: 'Layout/Search Result Item',
  component: SearchResultItem,
  args: { href: '#', name: '고대의 균열 추적자', roleLabel: '일반', query: '균열' },
  parameters: figma('395-1849'),
  decorators: [
    (Story) => (
      <div className="w-(--ak-layout-sidebar-width) px-ak-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchResultItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: figma('395-1837'),
};

export const Hover: Story = {
  parameters: { ...figma('395-1843'), pseudo: { hover: true } },
};
