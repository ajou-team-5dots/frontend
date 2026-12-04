import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SegmentedControl } from './segmented-control';

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Items=2|3 (03 · 컴포넌트 > 03 선택). The first item is selected,
// as in Figma. Item states (Hover/Focus/Disabled) are in Controls/Segment.
const meta = {
  title: 'Controls/Segmented Control',
  component: SegmentedControl,
  parameters: figma('290-106'),
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Items2: Story = {
  name: 'Items=2',
  args: {
    'aria-label': '비교 단위',
    items: [
      { value: 'daily', label: '일간' },
      { value: 'weekly', label: '주간' },
    ],
  },
  parameters: figma('290-94'),
};

export const Items3: Story = {
  name: 'Items=3',
  args: {
    'aria-label': '차트 지표',
    items: [
      { value: 'encounters', label: '교전 수' },
      { value: 'entries', label: '입장 횟수' },
      { value: 'death-rate-7d', label: '7일 이동 사망률' },
    ],
  },
  parameters: figma('290-99'),
};
