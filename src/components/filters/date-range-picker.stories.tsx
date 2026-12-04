import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { DateRangePicker } from './date-range-picker';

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

// Single Figma component (no variants).
export const DateRangePickerStory: Story = {
  name: 'Date Range Picker',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Figma 328×365 (five weeks).
    const picker = canvas.getByRole('grid').parentElement;
    const rect = picker?.getBoundingClientRect();
    await expect({ width: rect?.width, height: rect?.height }).toEqual({ width: 328, height: 365 });
    await expect(canvas.getByRole('button', { name: '다음 달' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: '2026년 11월 17일' })).toBeDisabled();
    await expect(canvas.getByText('11.10 – 11.16 · 7일')).toBeVisible();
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
