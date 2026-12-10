import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { RetryErrorState } from './retry-error';

const FIGMA =
  'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=';

// Figma 오류 (306:1043) as every card and section shows it (메인 · 던전 · 몬스터): one story per
// kind of failure that changes what the panel offers.
const meta = {
  title: 'Feedback/Retry Error State',
  component: RetryErrorState,
  args: {
    error: { kind: 'network', status: null, retryAfter: null },
    height: 300,
    pending: false,
    onRetry: fn(),
  },
  parameters: {
    nextjs: { appDirectory: true },
    design: { type: 'figma', url: `${FIGMA}306-1043` },
  },
  decorators: [
    (Story) => (
      <div className="flex w-175">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RetryErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;

// A second try can help: the button calls onRetry; the panel keeps the held height.
export const Network: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByText(/백엔드에 연결하지 못했습니다/)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '다시 시도' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
    const held = canvasElement.querySelector('svg[aria-hidden]');
    await expect(held?.getAttribute('height')).toBe('300');
  },
};

// A wrong key needs a new key, not a second try: no button.
export const Unauthorized: Story = {
  args: { error: { kind: 'unauthorized', status: 401, retryAfter: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/API 키가 맞지 않아 .*\(401\)/)).toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: '다시 시도' })).toBeNull();
  },
};

// While asking again the button goes away.
export const Pending: Story = {
  args: { pending: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: '다시 시도' })).toBeNull();
  },
};
