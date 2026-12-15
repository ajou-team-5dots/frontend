import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

import { TextLink } from '@/components/layout/text-link';

import { ChangeBadge } from './change-badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogRow,
  DialogTrigger,
} from './dialog';
import { InfoTrigger } from './info-trigger';

// Text widths differ by 1–2px between macOS and the Linux CI browser, so widths that come from
// text are not compared with Figma numbers. The play functions check the hug structure instead
// (box = children + padding + gap, within 0.5px); sizes that do not depend on text are exact.
async function expectSum(actual: number, expected: number) {
  await expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.5);
}

// Dialog is a single Figma component (no variants), so there is one story. It starts open so
// the story shows the Figma frame; the Info Trigger behind the scrim reopens it after closing.
// 12-15 colors: the ↑/↓ badge text on its fill is Figma's increase 4.48:1 and decrease 4.03:1
// (under 4.5:1). Kept as in Figma and recorded as a hold in tokens.json; the up/down badges skip
// the color-contrast rule, except low-sample ones (data-sample="low"), which pass and stay checked.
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
    a11y: {
      config: {
        rules: [
          {
            id: 'color-contrast',
            selector:
              '*:not([data-direction="up"]:not([data-sample="low"])):not([data-direction="down"]:not([data-sample="low"]))',
          },
        ],
      },
    },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

// The Figma example: the cell detail of the main "특정 기간과 달라진 난이도" table.
export const Default: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger render={<InfoTrigger label="셀 상세" />} />
      <DialogContent overline="특정 기간과 달라진 난이도" title="바위산 · 처치율">
        <DialogRow label="비교 기준 기간 (11.16 – 11.22)" value="69.5%" sample="교전 1,433회" />
        <DialogRow label="조회 기간 (11.23 – 11.29)" value="67.2%" sample="교전 1,540회" />
        <DialogRow label="변화" value={<ChangeBadge direction="down" value="3.3%" />} />
        <DialogFooter>
          <TextLink label="바위산 상세 보기" href="/dungeons/rock" />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: async () => {
    await document.fonts.ready;
    // The dialog is in a portal, outside the story canvas.
    const value = await screen.findByText('67.2%');
    const row = value.parentElement?.parentElement;
    const popup = await screen.findByRole('dialog');
    if (!row) throw new Error('Dialog row not found');
    const rowBox = row.getBoundingClientRect();
    const valueBox = value.getBoundingClientRect();
    // Not from text, exact as Figma 292:312: width 520, border 1, radius 18, padding 20/24/24/24,
    // row 66 (12 + 22 + 20 + 12, plus the 1px line on top).
    const style = getComputedStyle(popup);
    await expect({
      width: popup.getBoundingClientRect().width,
      border: style.borderTopWidth,
      radius: style.borderTopLeftRadius,
      padding: style.padding,
      row: rowBox.height,
    }).toEqual({ width: 520, border: '1px', radius: '18px', padding: '20px 24px 24px', row: 67 });
    // The value column ends at the row's right edge (Figma values align right).
    await expectSum(valueBox.right, rowBox.right);
  },
};

// Criteria explanation in the same frame: a description, then key–value rows.
export const Criteria: Story = {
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
      </DialogContent>
    </Dialog>
  ),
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
