import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { DateRangePicker } from './date-range-picker';

// The positioner snaps the popup to whole pixels (transform translate), while the anchor edge
// can sit on a fraction from text widths (fonts differ between macOS and the Linux CI), so edges
// may differ by up to half a pixel.

const FIGMA_FILE = 'https://www.figma.com/design/weiDVRGU0eJfFiEmsXTxDv/Akkadia-Dashboard-v3-new';

// Same data as the Figma component: November 2026, 11.10–11.16 selected, no data after 11.16
// (17–30 Disabled, next month Disabled). Today is 11.16, hidden under the filled range end.
const meta = {
  title: 'Filters/Date Range Picker',
  component: DateRangePicker,
  args: {
    defaultValue: { start: new Date(2026, 10, 10), end: new Date(2026, 10, 16) },
    maxDate: new Date(2026, 10, 16),
    today: new Date(2026, 10, 16),
    onApply: fn(),
    onCancel: fn(),
  },
  parameters: {
    design: { type: 'figma', url: `${FIGMA_FILE}?node-id=392-1844` },
  },
} satisfies Meta<typeof DateRangePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

// One story per Figma variant: Hint=Off|Next month, plus the Show helper / Show warning /
// Blocked setups the Figma doc describes.
export const DateRangePickerStory: Story = {
  name: 'Hint=Off',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Figma 328×365 (five weeks).
    const picker = canvas.getByRole('grid').parentElement;
    const rect = picker?.getBoundingClientRect();
    await expect({ width: rect?.width, height: rect?.height }).toEqual({ width: 328, height: 365 });
    // No later data: the next month is off but focusable for its hint (Hint=Next month).
    await expect(canvas.getByRole('button', { name: '다음 달' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(canvas.getByRole('button', { name: '2026년 11월 17일' })).toBeDisabled();
    await expect(canvas.getByText('11.10 – 11.16 · 7일')).toBeVisible();
  },
};

export const HintNextMonth: Story = {
  name: 'Hint=Next month',
  parameters: { design: { type: 'figma', url: `${FIGMA_FILE}?node-id=1027-4743` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: '다음 달' });
    await userEvent.hover(next);
    const hint = await screen.findByText('가장 최근 기간입니다', {
      ignore: 'script, style, [hidden]',
    });
    // Figma 1027:4743: 8 under the next-month button, right edges aligned.
    await waitFor(async () => {
      const box = hint.getBoundingClientRect();
      const button = next.getBoundingClientRect();
      await expect({
        gap: Math.abs(box.top - button.bottom - 8) <= 0.5,
        right: Math.abs(box.right - button.right) <= 0.5,
      }).toEqual({ gap: true, right: true });
    });
  },
};

// Figma Calendar Button Open (1162:6695): the comparison period picker. Viewed period 11.23–11.29
// is Blocked, helper on two lines (picker 413 high).
export const BlockedWithHelper: Story = {
  name: 'Blocked + Show helper',
  args: {
    defaultValue: { start: new Date(2026, 10, 16), end: new Date(2026, 10, 22) },
    maxDate: new Date(2026, 10, 29),
    today: new Date(2026, 10, 29),
    isDateBlocked: (date: Date) => date >= new Date(2026, 10, 23),
    helper: '이 표에만 적용 · 기본은 직전 7일\n취소선 날짜 = 조회 기간(겹칠 수 없음)',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA_FILE}?node-id=1162-6695` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const picker = canvas.getByRole('grid').parentElement?.getBoundingClientRect();
    await expect({ width: picker?.width, height: picker?.height }).toEqual({
      width: 328,
      height: 413,
    });
    await expect(canvas.getByRole('button', { name: '2026년 11월 23일' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '2026년 11월 22일' })).toBeEnabled();
  },
};

// Figma Show warning (the header picker, when the new period would overlap a picked comparison).
export const Warning: Story = {
  name: 'Show warning',
  args: {
    warning: '적용하면 비교 기준 기간이\n11.09 – 11.15로 옮겨집니다.',
    helper: '메인 · 던전 · 몬스터 화면 모두 이 기간으로 집계합니다',
  },
  parameters: { design: { type: 'figma', url: `${FIGMA_FILE}?node-id=1027-4424` } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const warning = canvas.getByRole('status');
    // Figma Warning row: info 16 + 8 + text 270 = 294, text two lines of AK/Caption (36).
    const text = warning.lastElementChild?.getBoundingClientRect();
    await expect({ width: text?.width, height: text?.height }).toEqual({ width: 270, height: 36 });
  },
};

// Behavior check, not a Figma variant (no node): reaching the last month with the keyboard turns
// the next-month button off in place, so focus stays on it (regression: it fell to <body>).
export const FocusStaysOnLastMonth: Story = {
  name: 'Focus stays on the last month (behavior)',
  args: { defaultValue: { start: new Date(2026, 9, 10), end: new Date(2026, 9, 16) } },
  parameters: { design: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: '다음 달' });
    next.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('2026년 11월', { selector: 'p' })).toBeVisible();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByText('2026년 11월', { selector: 'p' })).toBeVisible();
  },
};

// Behavior check, not a Figma variant (no node): a range may not cross Blocked days (11.05–11.07).
// 11.03 then 11.09 starts over at 11.09; by week, a week holding a blocked day starts at the day.
export const NoRangeAcrossBlocked: Story = {
  name: 'No range across blocked days (behavior)',
  args: {
    isDateBlocked: (date: Date) => date >= new Date(2026, 10, 5) && date <= new Date(2026, 10, 7),
  },
  parameters: { design: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 3일' }));
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 9일' }));
    await expect(canvas.getByText('11.09 · 1일')).toBeVisible();
    // A range that does not cross them is kept.
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 12일' }));
    await expect(canvas.getByText('11.09 – 11.12 · 4일')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      start: new Date(2026, 10, 9),
      end: new Date(2026, 10, 12),
    });
  },
};

export const NoWeekAcrossBlocked: Story = {
  name: 'No week across blocked days (behavior)',
  args: {
    unit: 'week',
    defaultValue: null,
    isDateBlocked: (date: Date) => date >= new Date(2026, 10, 5) && date <= new Date(2026, 10, 7),
  },
  parameters: { design: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The week of 11.04 (11.01–11.07) holds the blocked days.
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 4일' }));
    await expect(canvas.getByText('11.04 · 1일')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 10일' }));
    await expect(canvas.getByText('11.08 – 11.14 · 7일')).toBeVisible();
  },
};

// Behavior check, not a Figma variant (no node): pick 11.03 then 11.05 and apply.
export const PickAndApply: Story = {
  name: 'Pick and apply (behavior)',
  parameters: { design: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 3일' }));
    await expect(canvas.getByText('11.03 · 1일')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 5일' }));
    await expect(canvas.getByText('11.03 – 11.05 · 3일')).toBeVisible();
    // Arrow keys move between days.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: '2026년 11월 4일' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: '적용' }));
    await expect(args.onApply).toHaveBeenCalledWith({
      start: new Date(2026, 10, 3),
      end: new Date(2026, 10, 5),
    });
  },
};

// Behavior check, not a Figma variant (no node): after changing the month with the buttons, the
// arrow keys start from the day in the tab order of the shown month (regression: they jumped back).
export const KeyboardAfterMonthChange: Story = {
  name: 'Keyboard after month change (behavior)',
  parameters: { design: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '2026년 11월 9일' }));
    await userEvent.click(canvas.getByRole('button', { name: '이전 달' }));
    await expect(canvas.getByText('2026년 10월', { selector: 'p' })).toBeVisible();
    // Previous month → next month → the day in the tab order (10.01, first open day).
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: '2026년 10월 1일' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: '2026년 10월 2일' })).toHaveFocus();
  },
};
