import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { compareDay, type DateRange } from './date-range';
import { PeriodStepper } from './period-stepper';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId}` },
});

// One story per Figma variant: Boundary=None|Start|End|Both × Hint=Off|Next. A next button off
// at the boundary stays focusable (aria-disabled) for its hint.
const meta = {
  title: 'Filters/Period Stepper',
  component: PeriodStepper,
  args: {
    label: '조회 기간',
    defaultValue: { start: new Date(2026, 10, 10), end: new Date(2026, 10, 16) },
    maxDate: new Date(2026, 10, 16),
    today: new Date(2026, 10, 16),
    boundary: 'none',
    onValueChange: fn(),
  },
  parameters: figma('291-232'),
} satisfies Meta<typeof PeriodStepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const None: Story = {
  parameters: figma('291-187'),
  play: async ({ canvasElement }) => {
    // Figma: buttons 36×36, gap 6, height 36.
    const canvas = within(canvasElement);
    const previous = canvas.getByRole('button', { name: '이전 기간' }).getBoundingClientRect();
    const field = canvas.getByRole('button', { name: /조회 기간/ }).getBoundingClientRect();
    await expect({
      width: previous.width,
      height: previous.height,
      gap: field.left - previous.right,
    }).toEqual({ width: 36, height: 36, gap: 6 });
  },
};

export const Start: Story = {
  args: { boundary: 'start' },
  parameters: figma('291-202'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: '이전 기간' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '다음 기간' })).toBeEnabled();
  },
};

export const End: Story = {
  args: { boundary: 'end' },
  parameters: figma('291-217'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: '다음 기간' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(canvas.getByRole('button', { name: '이전 기간' })).toBeEnabled();
  },
};

export const Both: Story = {
  args: { boundary: 'both' },
  parameters: figma('964-7264'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: '이전 기간' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '다음 기간' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

const hintPlay: Story['play'] = async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  const next = canvas.getByRole('button', { name: '다음 기간' });
  await userEvent.hover(next);
  const hint = await screen.findByText('가장 최근 기간입니다', {
    ignore: 'script, style, [hidden]',
  });
  const stepper = canvas.getByRole('group', { name: '조회 기간' }).getBoundingClientRect();
  // Figma 1027:5511: hint 8 under the stepper (36 + 8 = 44), right edges aligned.
  await waitFor(async () => {
    const box = hint.getBoundingClientRect();
    await expect({
      gap: Math.abs(box.top - stepper.bottom - 8) <= 0.5,
      right: Math.abs(box.right - stepper.right) <= 0.5,
    }).toEqual({ gap: true, right: true });
  });
  // The hint is also the button's description; a click does nothing.
  await expect(next).toHaveAccessibleDescription('가장 최근 기간입니다');
  await userEvent.click(next);
  await expect(args.onValueChange).not.toHaveBeenCalled();
};

export const EndHintNext: Story = {
  name: 'End, Hint=Next',
  args: { boundary: 'end' },
  parameters: figma('1027-5511'),
  decorators: [
    (Story) => (
      <div className="flex justify-center pb-ak-64">
        <Story />
      </div>
    ),
  ],
  play: hintPlay,
};

export const BothHintNext: Story = {
  name: 'Both, Hint=Next',
  args: { boundary: 'both' },
  parameters: figma('1027-5652'),
  decorators: EndHintNext.decorators,
  play: hintPlay,
};

// Behavior check, not a Figma variant (no node): previous moves the period back by 7 days.
export const StepBack: Story = {
  name: 'Step back (behavior)',
  parameters: { design: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '이전 기간' }));
    await expect(canvas.getByText('11.03 – 11.09 · 7일')).toBeVisible();
    await expect(args.onValueChange).toHaveBeenCalledWith({
      start: new Date(2026, 10, 3),
      end: new Date(2026, 10, 9),
    });
  },
};

const LAST_DAY = new Date(2026, 10, 16);

// The page decides the boundary from the period, as the header does.
function SteppingToEnd() {
  const [range, setRange] = useState<DateRange>({
    start: new Date(2026, 10, 3),
    end: new Date(2026, 10, 9),
  });
  return (
    <PeriodStepper
      label="조회 기간"
      value={range}
      onValueChange={setRange}
      boundary={compareDay(range.end, LAST_DAY) >= 0 ? 'end' : 'none'}
      maxDate={LAST_DAY}
      today={LAST_DAY}
    />
  );
}

// Behavior check, not a Figma variant (no node): stepping onto the last period with the keyboard
// turns the next button off in place, so focus stays on it (regression: it fell to <body>).
export const FocusStaysAtEnd: Story = {
  name: 'Focus stays at the last period (behavior)',
  parameters: { design: undefined },
  render: () => <SteppingToEnd />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: '다음 기간' });
    next.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('11.10 – 11.16 · 7일')).toBeVisible();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toHaveFocus();
    // Off now: Enter does nothing more.
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('11.10 – 11.16 · 7일')).toBeVisible();
  },
};
