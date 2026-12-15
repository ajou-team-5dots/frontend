import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';

import { NoRecordNotice } from './no-record-notice';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma No-record notice in 메인 · 카드 2 비교 기록 없음 (1073:18033), 499 wide as in the card.
const meta = {
  title: 'Feedback/No-record Notice',
  component: NoRecordNotice,
  args: { message: '비교할 이전 기간의 기록이 없습니다.' },
  parameters: { design: { type: 'figma', url: `${FIGMA}1073-18045` } },
  decorators: [
    (Story) => (
      <div className="w-125">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NoRecordNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const notice = within(canvasElement).getByRole('status');
    const style = getComputedStyle(notice);
    const close = within(notice).getByRole('button', { name: '안내 닫기' });
    // Figma 1073:18045: 36 high (4 + 28 + 4), 12 left · 4 right, radius 8; close 28.
    await expect({
      height: notice.getBoundingClientRect().height,
      left: style.paddingLeft,
      right: style.paddingRight,
      radius: style.borderTopLeftRadius,
      close: close.getBoundingClientRect().width,
    }).toEqual({ height: 36, left: '12px', right: '4px', radius: '8px', close: 28 });
    await userEvent.click(close);
    await expect(within(canvasElement).queryByRole('status')).toBeNull();
  },
};
