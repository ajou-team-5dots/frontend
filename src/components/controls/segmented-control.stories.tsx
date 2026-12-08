import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { SegmentedControl } from './segmented-control';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Items=2|3, Hint=Off|On (03 · 컴포넌트 > 03 선택). The first item is selected,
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
    label: '비교 단위',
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
    label: '차트 지표',
    items: [
      { value: 'encounters', label: '교전 수' },
      { value: 'entries', label: '입장 횟수' },
      { value: 'death-rate-7d', label: '7일 이동 사망률' },
    ],
  },
  parameters: figma('290-99'),
};

export const Items2HintOn: Story = {
  name: 'Items=2, Hint=On',
  args: {
    label: '집계 기간',
    items: [
      { value: 'period', label: '조회 기간' },
      {
        value: 'all',
        label: '전체 날짜',
        hint: '데이터가 있는 모든 날짜로 이 섹션만 다시 계산합니다.\n헤더의 조회 기간은 그대로입니다.',
      },
    ],
  },
  parameters: figma('1023-4373'),
  decorators: [
    (Story) => (
      // Room on the left and below for the right-aligned hint (Figma 336 wide, 44 down).
      <div className="flex justify-center pb-ak-64">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole('button', { name: '전체 날짜' }));
    const hint = await screen.findByText(/데이터가 있는 모든 날짜로/, {
      ignore: 'script, style, [hidden]',
    });
    const group = canvas.getByRole('group', { name: '집계 기간' }).getBoundingClientRect();
    // Figma 1023:4373: hint 8 under the control (36 + 8 = 44), right edges aligned. Waits for the
    // 120ms entry motion (4px) to end.
    await waitFor(async () => {
      const box = hint.getBoundingClientRect();
      await expect({
        gap: Math.abs(box.top - group.bottom - 8) <= 0.5,
        right: Math.abs(box.right - group.right) <= 0.5,
      }).toEqual({ gap: true, right: true });
    });
    // Not from text: Type=Hint padding 8/12.
    await expect(getComputedStyle(hint).padding).toBe('8px 12px');
  },
};
