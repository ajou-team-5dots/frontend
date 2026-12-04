import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

import { Dialog, DialogContent, DialogDescription, DialogRow, DialogTrigger } from './dialog';
import { InfoTrigger } from './info-trigger';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

// Dialog is a single Figma component (no variants), so there is one story. It starts open so
// the story shows the Figma frame; the Info Trigger behind the scrim reopens it after closing.
const meta = {
  title: 'Display/Dialog',
  component: Dialog,
  // An open modal would cover the autodocs page, so this component has no docs page.
  tags: ['!autodocs'],
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new?node-id=292-312',
    },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger render={<InfoTrigger label="판정 기준" />} />
      <DialogContent title="난이도 판정 기준">
        <DialogDescription>
          선택한 기간의 사망률·처치율·처치 시간·잃은 HP를 같은 던전의 평소값과 비교합니다.
        </DialogDescription>
        <DialogRow label="현재값" value="0%" />
        <DialogRow label="평소값" value="2.5%" />
        <DialogRow label="표본 수" value="1,957런" />
      </DialogContent>
    </Dialog>
  ),
  play: async () => {
    await document.fonts.ready;
    // The dialog is in a portal, outside the story canvas.
    const value = await screen.findByText('1,957런');
    const row = value.parentElement;
    if (!row) throw new Error('Dialog row not found');
    const rowBox = row.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    // Not from text, exact as Figma 292:328: row height 44.
    await expect(rowBox.height).toBe(44);
    // Hug: the value hugs its text (Figma 55 on macOS) and ends at the row's right edge.
    await expect(valueBox.width).toBeLessThan(rowBox.width / 2);
    await expectSum(valueBox.right, rowBox.right);
  },
};

// Not Figma variants: how the dialog opens decides whether the close button shows its ring.
// The Figma frame has no ring, so opening with the mouse must not draw one.
function ClosedDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<InfoTrigger label="판정 기준" />} />
      <DialogContent title="난이도 판정 기준">
        <DialogDescription>
          선택한 기간의 사망률·처치율·처치 시간·잃은 HP를 같은 던전의 평소값과 비교합니다.
        </DialogDescription>
        <DialogRow label="현재값" value="0%" />
      </DialogContent>
    </Dialog>
  );
}

export const MouseOpen: Story = {
  render: () => <ClosedDialog />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: '판정 기준' }));
    const close = await screen.findByRole('button', { name: '닫기' });
    await waitFor(() => expect(close).toHaveFocus());
    await expect(close.matches(':focus-visible')).toBe(false);
    await expect(getComputedStyle(close).boxShadow).toBe('none');
  },
};

export const KeyboardOpen: Story = {
  render: () => <ClosedDialog />,
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const close = await screen.findByRole('button', { name: '닫기' });
    await waitFor(() => expect(close).toHaveFocus());
    await expect(close.matches(':focus-visible')).toBe(true);
  },
};
